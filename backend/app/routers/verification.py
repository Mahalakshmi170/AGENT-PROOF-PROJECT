import json

from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import Finding, Project, Verification, utcnow
from app.services.audit import log_event
from app.services.verification_service import (
    MAX_FILE_BYTES,
    VerificationError,
    create_verification,
    list_project_findings,
    serialize_finding,
    serialize_verification,
)

router = APIRouter()


class FindingResolutionRequest(BaseModel):
    note: str = Field(min_length=1)
    actor: str = Field(min_length=1)


@router.post("/api/projects/{project_id}/verify")
async def verify_project(
    project_id: int,
    files: list[UploadFile] = File(...),
    actor: str = Form(...),
    db: Session = Depends(get_db),
):
    project = db.query(Project).filter(Project.id == project_id).first()
    if project is None:
        raise HTTPException(status_code=404, detail="Project not found")

    actor = actor.strip()
    if not actor:
        raise HTTPException(status_code=400, detail="actor is required")
    if not files:
        raise HTTPException(status_code=400, detail="At least one JSON file is required")

    uploaded = []
    for index, upload in enumerate(files, start=1):
        filename = upload.filename or f"file_{index}.json"
        content = await upload.read(MAX_FILE_BYTES + 1)
        if len(content) > MAX_FILE_BYTES:
            raise HTTPException(status_code=400, detail=f"File '{filename}' exceeds 1 MB")
        try:
            text = content.decode("utf-8")
        except UnicodeDecodeError:
            raise HTTPException(status_code=400, detail=f"Invalid JSON in file '{filename}'")
        try:
            data = json.loads(text)
        except json.JSONDecodeError:
            raise HTTPException(status_code=400, detail=f"Invalid JSON in file '{filename}'")
        if not isinstance(data, dict):
            raise HTTPException(status_code=400, detail=f"Invalid JSON in file '{filename}': expected a JSON object")
        uploaded.append({"filename": filename, "text": text, "data": data})

    try:
        verification = create_verification(db, project, uploaded, actor)
    except VerificationError as exc:
        raise HTTPException(status_code=400, detail=str(exc))

    log_event(
        db,
        project.id,
        actor,
        "verification.created",
        {"verification_id": verification.id, "files": [item["filename"] for item in uploaded]},
    )
    db.commit()
    db.refresh(verification)
    return serialize_verification(db, verification)


@router.get("/api/verifications/{verification_id}")
def get_verification(verification_id: int, db: Session = Depends(get_db)):
    verification = db.query(Verification).filter(Verification.id == verification_id).first()
    if verification is None:
        raise HTTPException(status_code=404, detail="Verification not found")
    return serialize_verification(db, verification)


@router.get("/api/projects/{project_id}/findings")
def get_project_findings(project_id: int, db: Session = Depends(get_db)):
    project = db.query(Project).filter(Project.id == project_id).first()
    if project is None:
        raise HTTPException(status_code=404, detail="Project not found")
    return list_project_findings(db, project_id)


@router.patch("/api/findings/{finding_id}")
def resolve_finding(finding_id: int, payload: FindingResolutionRequest, db: Session = Depends(get_db)):
    finding = db.query(Finding).filter(Finding.id == finding_id).first()
    if finding is None:
        raise HTTPException(status_code=404, detail="Finding not found")

    finding.status = "resolved"
    finding.resolution_note = payload.note
    finding.resolved_by = payload.actor
    finding.resolved_at = utcnow()
    log_event(
        db,
        finding.verification.project_id,
        payload.actor,
        "finding.resolved",
        {
            "finding_id": finding.id,
            "category": finding.category,
            "result": finding.result,
            "status": finding.status,
        },
    )
    db.commit()
    db.refresh(finding)
    return serialize_finding(finding)
