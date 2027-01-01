from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import AgentRun, Decision, Project, Recommendation, utcnow
from app.schemas import DecisionCreate, DecisionRead
from app.services.audit import log_event
from app.services.conflicts import normalise

router = APIRouter()


def _latest_run(db: Session, project_id: int):
    return (
        db.query(AgentRun)
        .filter(AgentRun.project_id == project_id)
        .order_by(AgentRun.created_at.desc(), AgentRun.id.desc())
        .first()
    )


def _sync_recommendations(db: Session, project_id: int, category: str, approved_value: str) -> None:
    run = _latest_run(db, project_id)
    if run is None:
        return

    recommendations = (
        db.query(Recommendation)
        .filter(Recommendation.run_id == run.id, Recommendation.category == category)
        .all()
    )
    for rec in recommendations:
        if normalise(rec.value) == normalise(approved_value):
            rec.status = "approved"
        elif rec.status == "approved":
            rec.status = "pending"


@router.get("/api/projects/{project_id}/decisions", response_model=list[DecisionRead])
def list_decisions(project_id: int, db: Session = Depends(get_db)):
    project = db.query(Project).filter(Project.id == project_id).first()
    if project is None:
        raise HTTPException(status_code=404, detail="Project not found")
    return (
        db.query(Decision)
        .filter(Decision.project_id == project_id)
        .order_by(Decision.category.asc())
        .all()
    )


@router.post("/api/projects/{project_id}/decisions", response_model=DecisionRead)
def create_or_update_decision(project_id: int, payload: DecisionCreate, db: Session = Depends(get_db)):
    project = db.query(Project).filter(Project.id == project_id).first()
    if project is None:
        raise HTTPException(status_code=404, detail="Project not found")

    category = payload.category.value
    decision = (
        db.query(Decision)
        .filter(Decision.project_id == project_id, Decision.category == category)
        .first()
    )
    created = decision is None
    if decision is None:
        decision = Decision(
            project_id=project_id,
            category=category,
            approved_value=payload.approved_value,
            approved_by=payload.actor,
            approved_at=utcnow(),
        )
        db.add(decision)
    else:
        decision.approved_value = payload.approved_value
        decision.approved_by = payload.actor
        decision.approved_at = utcnow()

    db.flush()
    _sync_recommendations(db, project_id, category, payload.approved_value)
    log_event(
        db,
        project_id,
        payload.actor,
        "decision.approved",
        {
            "category": category,
            "approved_value": payload.approved_value,
            "created": created,
        },
    )
    db.commit()
    db.refresh(decision)
    return decision
