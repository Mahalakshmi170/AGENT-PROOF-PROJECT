import json
import os
import urllib.error
import urllib.request
from typing import Any, Optional

from app.models import AgentRun, Project, Recommendation

CATEGORIES = ("database", "backend", "frontend")
AGENTS = ("Planner", "Researcher", "Developer")

DEMO_VALUES = {
    "Planner": {
        "database": ("PostgreSQL", "Demo mode: Planner recommends PostgreSQL for reliable relational data."),
        "backend": ("FastAPI", "Demo mode: Planner recommends FastAPI for the backend service."),
        "frontend": ("React", "Demo mode: Planner recommends React for the frontend."),
    },
    "Researcher": {
        "database": ("PostgreSQL", "Demo mode: Researcher recommends PostgreSQL for mature ecosystem support."),
        "backend": ("FastAPI", "Demo mode: Researcher recommends FastAPI for async API development."),
        "frontend": ("React", "Demo mode: Researcher recommends React for component-driven UI."),
    },
    "Developer": {
        "database": ("MongoDB", "Demo mode: Developer recommends MongoDB for flexible document storage."),
        "backend": ("FastAPI", "Demo mode: Developer recommends FastAPI for rapid backend iteration."),
        "frontend": ("React", "Demo mode: Developer recommends React for maintainable UI code."),
    },
}


def _llm_config() -> Optional[dict[str, str]]:
    api_key = os.getenv("LLM_API_KEY") or os.getenv("OPENAI_API_KEY")
    if not api_key:
        return None
    base_url = os.getenv("LLM_BASE_URL", "https://api.openai.com/v1").rstrip("/")
    model = os.getenv("LLM_MODEL", "gpt-4o-mini")
    provider = os.getenv("LLM_PROVIDER") or ("openai" if "openai" in base_url else "openai-compatible")
    return {
        "api_key": api_key,
        "base_url": base_url,
        "model": model,
        "provider": provider,
    }


def _extract_json(text: Optional[str]) -> Optional[dict[str, Any]]:
    if not text:
        return None
    try:
        parsed = json.loads(text)
        if isinstance(parsed, dict):
            return parsed
    except Exception:
        pass
    start = text.find("{")
    end = text.rfind("}")
    if start == -1 or end == -1 or end <= start:
        return None
    try:
        parsed = json.loads(text[start : end + 1])
    except Exception:
        return None
    return parsed if isinstance(parsed, dict) else None


def _validate_recommendation(data: Optional[dict[str, Any]], category: str, default_source: str) -> Optional[dict[str, str]]:
    if not isinstance(data, dict):
        return None
    if data.get("category") != category:
        return None
    value = str(data.get("value") or "").strip()
    reason = str(data.get("reason") or "").strip()
    source = str(data.get("source") or default_source).strip()
    if not value or not reason or not source:
        return None
    return {"category": category, "value": value, "reason": reason, "source": source}


def _demo_recommendation(agent: str, category: str) -> dict[str, str]:
    value, reason = DEMO_VALUES[agent][category]
    return {
        "category": category,
        "value": value,
        "reason": reason,
        "source": f"demo:{agent.lower()}",
    }


def _call_llm(agent: str, category: str, requirements: str, config: dict[str, str]) -> Optional[str]:
    url = f"{config['base_url']}/chat/completions"
    payload = {
        "model": config["model"],
        "messages": [
            {
                "role": "system",
                "content": "You are an AgentProof recommendation engine. Return only one JSON object with keys category, value, reason, source. No markdown.",
            },
            {
                "role": "user",
                "content": (
                    f"Project requirements:\n{requirements or 'No requirements provided.'}\n\n"
                    f"Agent: {agent}\nCategory: {category}\n"
                    f"Recommend one value for category '{category}'."
                ),
            },
        ],
        "temperature": 0.2,
    }
    request = urllib.request.Request(
        url,
        data=json.dumps(payload).encode("utf-8"),
        headers={
            "Content-Type": "application/json",
            "Authorization": f"Bearer {config['api_key']}",
        },
        method="POST",
    )
    try:
        with urllib.request.urlopen(request, timeout=20) as response:
            body = json.loads(response.read().decode("utf-8"))
        content = body["choices"][0]["message"]["content"]
        return content if isinstance(content, str) else None
    except Exception:
        return None


def _llm_recommendation(agent: str, category: str, requirements: str, config: dict[str, str]) -> Optional[dict[str, str]]:
    default_source = f"{config['provider']}:{config['model']}"
    for _ in range(2):
        content = _call_llm(agent, category, requirements, config)
        parsed = _extract_json(content)
        recommendation = _validate_recommendation(parsed, category, default_source)
        if recommendation is not None:
            return recommendation
    return None


def run_agents(db, project: Project) -> AgentRun:
    config = _llm_config()
    mode = "llm" if config else "demo"
    requirements = project.requirements or ""

    run = AgentRun(project_id=project.id, mode=mode)
    db.add(run)
    db.flush()

    for agent in AGENTS:
        for category in CATEGORIES:
            recommendation = None
            if config is not None:
                recommendation = _llm_recommendation(agent, category, requirements, config)
            if recommendation is None:
                recommendation = _demo_recommendation(agent, category)
            db.add(
                Recommendation(
                    run_id=run.id,
                    project_id=project.id,
                    agent=agent,
                    category=recommendation["category"],
                    value=recommendation["value"],
                    reason=recommendation["reason"],
                    source=recommendation["source"],
                    status="pending",
                )
            )

    db.flush()
    return run
