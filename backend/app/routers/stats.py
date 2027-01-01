from datetime import timezone

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import AgentRun, Decision, Finding, Project, Recommendation, Verification
from app.schemas import StatsResponse
from app.services.conflicts import find_conflicts

router = APIRouter()


def _latest_run(db: Session, project_id: int):
    return (
        db.query(AgentRun)
        .filter(AgentRun.project_id == project_id)
        .order_by(AgentRun.created_at.desc(), AgentRun.id.desc())
        .first()
    )


def _as_utc(value):
    if value is None:
        return None
    if value.tzinfo is None:
        return value.replace(tzinfo=timezone.utc)
    return value


@router.get("/api/projects/{project_id}/stats", response_model=StatsResponse)
def get_stats(project_id: int, db: Session = Depends(get_db)):
    project = db.query(Project).filter(Project.id == project_id).first()
    if project is None:
        raise HTTPException(status_code=404, detail="Project not found")

    decisions = db.query(Decision).filter(Decision.project_id == project_id).all()
    decided_categories = {decision.category for decision in decisions}

    conflict_count = 0
    run = _latest_run(db, project_id)
    if run is not None:
        recommendations = (
            db.query(Recommendation)
            .filter(Recommendation.run_id == run.id)
            .order_by(Recommendation.id.asc())
            .all()
        )
        items = [
            {
                "id": rec.id,
                "agent": rec.agent,
                "category": rec.category,
                "value": rec.value,
                "reason": rec.reason,
                "source": rec.source,
                "status": rec.status,
            }
            for rec in recommendations
        ]
        conflicts = find_conflicts(items)
        conflict_count = sum(
            1
            for conflict in conflicts
            if str(conflict.get("category")) not in decided_categories
        )

    latest_verification = (
        db.query(Verification)
        .filter(Verification.project_id == project_id)
        .order_by(Verification.created_at.desc(), Verification.id.desc())
        .first()
    )

    open_findings = 0
    progress = 0
    latest_verification_id = None
    if latest_verification is not None:
        latest_verification_id = latest_verification.id
        open_findings = (
            db.query(Finding)
            .filter(Finding.verification_id == latest_verification.id, Finding.status == "open")
            .count()
        )
        if decisions:
            matched = 0
            for decision in decisions:
                findings = (
                    db.query(Finding)
                    .filter(
                        Finding.verification_id == latest_verification.id,
                        Finding.decision_id == decision.id,
                    )
                    .all()
                )
                has_match = any(finding.result == "match" for finding in findings)
                has_mismatch = any(finding.result == "mismatch" for finding in findings)
                verification_is_newer = _as_utc(latest_verification.created_at) > _as_utc(
                    decision.approved_at
                )
                if has_match and not has_mismatch and verification_is_newer:
                    matched += 1
            progress = round(matched / len(decisions) * 100)

    return StatsResponse(
        decisions=len(decisions),
        conflicts=conflict_count,
        open_findings=open_findings,
        progress=progress,
        latest_verification_id=latest_verification_id,
    )
