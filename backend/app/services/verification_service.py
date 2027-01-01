import json
import re
from datetime import timezone
from typing import Any, Optional

from sqlalchemy.orm import Session

from app.models import Decision, Finding, Project, Verification, VerificationFile
from app.services.conflicts import normalise

REQUIRED_CATEGORIES = ("database", "backend", "frontend")
MAX_FILE_BYTES = 1024 * 1024


class VerificationError(ValueError):
    pass


def _as_utc(value):
    if value is None:
        return None
    if value.tzinfo is None:
        return value.replace(tzinfo=timezone.utc)
    return value


def _dt(value) -> Optional[str]:
    return value.isoformat() if value is not None else None


def _scalar_value(value: Any) -> Optional[str]:
    if value is None:
        return None
    if isinstance(value, str):
        return value
    if isinstance(value, bool):
        return "true" if value else "false"
    if isinstance(value, (int, float)):
        return str(value)
    if isinstance(value, dict):
        for key in ("value", "approved_value", "choice", "selected", "name"):
            if key in value:
                inner = _scalar_value(value[key])
                if inner is not None:
                    return inner
        if len(value) == 1:
            return _scalar_value(next(iter(value.values())))
        return json.dumps(value, sort_keys=True, separators=(",", ":"))
    if isinstance(value, list):
        return json.dumps(value, sort_keys=True, separators=(",", ":"))
    return str(value)


def _find_key_position(text: str, category: str):
    pattern = re.compile(rf'"{re.escape(category)}"\s*:')
    for number, line in enumerate(text.splitlines(), start=1):
        if pattern.search(line):
            snippet = line.strip()
            if len(snippet) > 500:
                snippet = snippet[:500]
            return number, snippet
    return None, None


def _extract_actual(text: str, data: dict[str, Any], category: str):
    line_number, snippet = _find_key_position(text, category)
    if not isinstance(data, dict) or category not in data:
        return False, None, None, None
    value = data.get(category)
    if value is None:
        return False, None, None, None
    actual = _scalar_value(value)
    if actual is None or actual == "":
        return False, None, None, None
    return True, actual, line_number, snippet


def create_verification(db: Session, project: Project, uploaded_files: list[dict[str, Any]], actor: str) -> Verification:
    decisions = db.query(Decision).filter(Decision.project_id == project.id).all()
    if not decisions:
        raise VerificationError("No approved decisions exist for this project")

    by_category = {decision.category: decision for decision in decisions}
    missing_categories = [category for category in REQUIRED_CATEGORIES if category not in by_category]
    if missing_categories:
        raise VerificationError("Approved decisions required for: " + ", ".join(missing_categories))

    verification = Verification(project_id=project.id, log=[])
    db.add(verification)
    db.flush()

    summary = {"match": 0, "mismatch": 0, "missing": 0}
    filenames = []

    for item in uploaded_files:
        verification_file = VerificationFile(
            verification_id=verification.id,
            filename=item["filename"],
            content=item["text"],
        )
        db.add(verification_file)
        db.flush()
        filenames.append(item["filename"])

        for category in REQUIRED_CATEGORIES:
            decision = by_category[category]
            found, actual, line_number, snippet = _extract_actual(item["text"], item["data"], category)
            if not found:
                result = "missing"
                actual_value = None
                status = "open"
                line_number = None
                snippet = None
            else:
                actual_value = actual
                result = "match" if normalise(actual) == normalise(decision.approved_value) else "mismatch"
                status = "passed" if result == "match" else "open"
            summary[result] += 1
            db.add(
                Finding(
                    verification_id=verification.id,
                    file_id=verification_file.id,
                    decision_id=decision.id,
                    category=category,
                    expected=decision.approved_value,
                    actual=actual_value,
                    line_number=line_number,
                    snippet=snippet,
                    result=result,
                    status=status,
                )
            )

    verification.log = [
        {
            "actor": actor,
            "action": "verification.created",
            "files": filenames,
            "summary": summary,
        }
    ]
    db.flush()
    return verification


def serialize_finding(finding: Finding) -> dict[str, Any]:
    return {
        "id": finding.id,
        "verification_id": finding.verification_id,
        "file_id": finding.file_id,
        "filename": finding.file.filename if finding.file else None,
        "decision_id": finding.decision_id,
        "category": finding.category,
        "expected": finding.expected,
        "actual": finding.actual,
        "line_number": finding.line_number,
        "snippet": finding.snippet,
        "result": finding.result,
        "status": finding.status,
        "resolution_note": finding.resolution_note,
        "resolved_by": finding.resolved_by,
        "resolved_at": _dt(finding.resolved_at),
    }


def serialize_verification(db: Session, verification: Verification) -> dict[str, Any]:
    findings = (
        db.query(Finding)
        .filter(Finding.verification_id == verification.id)
        .order_by(Finding.id.asc())
        .all()
    )
    files = (
        db.query(VerificationFile)
        .filter(VerificationFile.verification_id == verification.id)
        .order_by(VerificationFile.id.asc())
        .all()
    )
    decisions = db.query(Decision).filter(Decision.project_id == verification.project_id).all()
    verification_time = _as_utc(verification.created_at)
    outdated = any(
        (_as_utc(decision.approved_at) or verification_time) > verification_time
        for decision in decisions
    )
    passed = bool(findings) and all(finding.result == "match" for finding in findings)
    return {
        "id": verification.id,
        "created_at": _dt(verification.created_at),
        "outdated": outdated,
        "passed": passed,
        "log": verification.log or [],
        "files": [
            {"id": verification_file.id, "filename": verification_file.filename, "content": verification_file.content}
            for verification_file in files
        ],
        "findings": [serialize_finding(finding) for finding in findings],
    }


def list_project_findings(db: Session, project_id: int) -> list[dict[str, Any]]:
    findings = (
        db.query(Finding)
        .join(Verification)
        .filter(Verification.project_id == project_id)
        .order_by(Finding.id.asc())
        .all()
    )
    return [serialize_finding(finding) for finding in findings]
