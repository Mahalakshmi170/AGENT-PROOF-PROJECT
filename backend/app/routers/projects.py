from fastapi import APIRouter, Depends, HTTPException, Query, Response
from sqlalchemy import or_
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import (
    AgentRun,
    AuditEvent,
    Decision,
    Finding,
    Project,
    Recommendation,
    Verification,
    VerificationFile,
    utcnow,
)
from app.schemas import ProjectCreate, ProjectRead, ProjectUpdate
from app.services.audit import log_event

router = APIRouter()


@router.get("/api/projects", response_model=list[ProjectRead])
def list_projects(db: Session = Depends(get_db)):
    return db.query(Project).order_by(Project.created_at.desc(), Project.id.desc()).all()


@router.get("/api/projects/{project_id}", response_model=ProjectRead)
def get_project(project_id: int, db: Session = Depends(get_db)):
    project = db.query(Project).filter(Project.id == project_id).first()
    if project is None:
        raise HTTPException(status_code=404, detail="Project not found")
    return project


@router.post("/api/projects", response_model=ProjectRead, status_code=201)
def create_project(payload: ProjectCreate, db: Session = Depends(get_db)):
    project = Project(
        name=payload.name,
        description=payload.description,
        requirements=payload.requirements,
    )
    db.add(project)
    db.flush()
    log_event(db, project.id, payload.actor, "project.created", {"name": project.name})
    db.commit()
    db.refresh(project)
    return project


@router.patch("/api/projects/{project_id}", response_model=ProjectRead)
def update_project(project_id: int, payload: ProjectUpdate, db: Session = Depends(get_db)):
    project = db.query(Project).filter(Project.id == project_id).first()
    if project is None:
        raise HTTPException(status_code=404, detail="Project not found")

    data = payload.model_dump(exclude_unset=True, exclude={"actor"})
    for field, value in data.items():
        setattr(project, field, value)
    project.updated_at = utcnow()

    log_event(
        db,
        project.id,
        payload.actor or "unknown",
        "project.updated",
        {"fields": list(data.keys())},
    )
    db.commit()
    db.refresh(project)
    return project


@router.delete("/api/projects/{project_id}", status_code=204)
def delete_project(project_id: int, actor: str = Query(..., min_length=1), db: Session = Depends(get_db)):
    project = db.query(Project).filter(Project.id == project_id).first()
    if project is None:
        raise HTTPException(status_code=404, detail="Project not found")

    verification_ids = [
        row[0]
        for row in db.query(Verification.id).filter(Verification.project_id == project_id).all()
    ]
    decision_ids = [
        row[0]
        for row in db.query(Decision.id).filter(Decision.project_id == project_id).all()
    ]
    file_ids = []
    if verification_ids:
        file_ids = [
            row[0]
            for row in db.query(VerificationFile.id)
            .filter(VerificationFile.verification_id.in_(verification_ids))
            .all()
        ]

    finding_filters = []
    if verification_ids:
        finding_filters.append(Finding.verification_id.in_(verification_ids))
    if decision_ids:
        finding_filters.append(Finding.decision_id.in_(decision_ids))
    if file_ids:
        finding_filters.append(Finding.file_id.in_(file_ids))
    if finding_filters:
        db.query(Finding).filter(or_(*finding_filters)).delete(synchronize_session=False)

    if file_ids:
        db.query(VerificationFile).filter(VerificationFile.id.in_(file_ids)).delete(synchronize_session=False)
    db.query(Verification).filter(Verification.project_id == project_id).delete(synchronize_session=False)
    db.query(Recommendation).filter(Recommendation.project_id == project_id).delete(synchronize_session=False)
    db.query(AgentRun).filter(AgentRun.project_id == project_id).delete(synchronize_session=False)
    db.query(Decision).filter(Decision.project_id == project_id).delete(synchronize_session=False)
    db.query(AuditEvent).filter(AuditEvent.project_id == project_id).delete(synchronize_session=False)

    db.delete(project)
    db.commit()
    return Response(status_code=204)
