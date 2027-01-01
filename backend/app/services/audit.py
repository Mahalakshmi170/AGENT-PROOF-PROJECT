from app.models import AuditEvent


def log_event(db, project_id: int, actor: str, action: str, details) -> AuditEvent:
    event = AuditEvent(
        project_id=project_id,
        actor=actor,
        action=action,
        details=details,
    )
    db.add(event)
    db.flush()
    return event
