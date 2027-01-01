from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import Project
from app.services.agent_runner import run_agents
from app.services.audit import log_event

router = APIRouter()


class AgentRunRequest(BaseModel):
    actor: str = Field(min_length=1)


@router.post("/api/projects/{project_id}/agents/run")
def run_project_agents(project_id: int, payload: AgentRunRequest, db: Session = Depends(get_db)):
    project = db.query(Project).filter(Project.id == project_id).first()
    if project is None:
        raise HTTPException(status_code=404, detail="Project not found")

    run = run_agents(db, project)
    log_event(
        db,
        project_id,
        payload.actor,
        "agents.run",
        {"mode": run.mode, "run_id": run.id},
    )
    db.commit()
    db.refresh(run)
    return {"run_id": run.id, "mode": run.mode}
