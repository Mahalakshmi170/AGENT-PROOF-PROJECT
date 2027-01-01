from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import AgentRun, Project, Recommendation
from app.schemas import RecommendationRead, RecommendationStatus, RecommendationUpdate, RecommendationsResponse
from app.services.audit import log_event
from app.services.conflicts import find_conflicts

router = APIRouter()


def _latest_run(db: Session, project_id: int):
    return (
        db.query(AgentRun)
        .filter(AgentRun.project_id == project_id)
        .order_by(AgentRun.created_at.desc(), AgentRun.id.desc())
        .first()
    )


def _recommendation_item(rec: Recommendation) -> dict:
    return {
        "id": rec.id,
        "agent": rec.agent,
        "category": rec.category,
        "value": rec.value,
        "reason": rec.reason,
        "source": rec.source,
        "status": rec.status,
    }


@router.get("/api/projects/{project_id}/recommendations", response_model=RecommendationsResponse)
def list_recommendations(project_id: int, db: Session = Depends(get_db)):
    project = db.query(Project).filter(Project.id == project_id).first()
    if project is None:
        raise HTTPException(status_code=404, detail="Project not found")

    run = _latest_run(db, project_id)
    if run is None:
        return {"items": [], "conflicts": []}

    recommendations = (
        db.query(Recommendation)
        .filter(Recommendation.run_id == run.id)
        .order_by(Recommendation.id.asc())
        .all()
    )
    items = [_recommendation_item(rec) for rec in recommendations]
    return {"items": items, "conflicts": find_conflicts(items)}


@router.patch("/api/recommendations/{recommendation_id}", response_model=RecommendationRead)
def update_recommendation(recommendation_id: int, payload: RecommendationUpdate, db: Session = Depends(get_db)):
    rec = db.query(Recommendation).filter(Recommendation.id == recommendation_id).first()
    if rec is None:
        raise HTTPException(status_code=404, detail="Recommendation not found")
    if payload.status != RecommendationStatus.REJECTED:
        raise HTTPException(status_code=400, detail="Only rejected recommendations can be updated")

    rec.status = payload.status.value
    log_event(
        db,
        rec.project_id,
        payload.actor,
        "recommendation.rejected",
        {
            "recommendation_id": rec.id,
            "category": rec.category,
            "value": rec.value,
            "reason": payload.reason,
        },
    )
    db.commit()
    db.refresh(rec)
    return rec
