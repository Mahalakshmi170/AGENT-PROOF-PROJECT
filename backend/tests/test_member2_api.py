from datetime import datetime, timedelta, timezone

from app.models import (
    AgentRun,
    AuditEvent,
    Decision,
    Finding,
    Project,
    Recommendation,
    Verification,
    VerificationFile,
)


def create_project(client, name="Alpha"):
    response = client.post(
        "/api/projects",
        json={"name": name, "description": "desc", "requirements": "req", "actor": "alice"},
    )
    assert response.status_code == 201, response.text
    return response.json()


def add_run(db, project_id, mode="test"):
    run = AgentRun(project_id=project_id, mode=mode)
    db.add(run)
    db.commit()
    db.refresh(run)
    return run


def add_recommendation(db, run_id, project_id, agent, category, value, status="pending"):
    rec = Recommendation(
        run_id=run_id,
        project_id=project_id,
        agent=agent,
        category=category,
        value=value,
        reason="reason",
        source="source",
        status=status,
    )
    db.add(rec)
    db.commit()
    db.refresh(rec)
    return rec


def add_verification(db, project_id, created_at=None):
    kwargs = {"project_id": project_id, "log": []}
    if created_at is not None:
        kwargs["created_at"] = created_at
    verification = Verification(**kwargs)
    db.add(verification)
    db.commit()
    db.refresh(verification)
    return verification


def add_file(db, verification_id, filename="config.json", content="{}"):
    file = VerificationFile(verification_id=verification_id, filename=filename, content=content)
    db.add(file)
    db.commit()
    db.refresh(file)
    return file


def add_finding(db, verification_id, file_id, decision_id, category, expected, result, status="open", actual=None):
    finding = Finding(
        verification_id=verification_id,
        file_id=file_id,
        decision_id=decision_id,
        category=category,
        expected=expected,
        actual=actual,
        result=result,
        status=status,
    )
    db.add(finding)
    db.commit()
    db.refresh(finding)
    return finding


def test_project_crud_and_validation(client):
    created = client.post(
        "/api/projects",
        json={"name": "Alpha", "description": "desc", "requirements": "req", "actor": "alice"},
    )
    assert created.status_code == 201, created.text
    project = created.json()
    project_id = project["id"]
    assert project["name"] == "Alpha"

    listed = client.get("/api/projects")
    assert listed.status_code == 200
    assert any(item["id"] == project_id for item in listed.json())

    got = client.get(f"/api/projects/{project_id}")
    assert got.status_code == 200
    assert got.json()["id"] == project_id

    missing = client.get("/api/projects/999999")
    assert missing.status_code == 404
    assert missing.json() == {"detail": "Project not found"}

    patched = client.patch(
        f"/api/projects/{project_id}",
        json={"description": "updated", "actor": "bob"},
    )
    assert patched.status_code == 200, patched.text
    assert patched.json()["description"] == "updated"
    assert patched.json()["name"] == "Alpha"

    bad = client.post("/api/projects", json={"name": "", "actor": "x"})
    assert bad.status_code == 422
    assert isinstance(bad.json()["detail"], str)

    deleted = client.delete(f"/api/projects/{project_id}?actor=alice")
    assert deleted.status_code == 204
    assert client.get(f"/api/projects/{project_id}").status_code == 404


def test_cascade_delete(client, db):
    project_id = create_project(client)["id"]
    run = add_run(db, project_id)
    add_recommendation(db, run.id, project_id, "planner", "database", "PostgreSQL")
    decision = client.post(
        f"/api/projects/{project_id}/decisions",
        json={"category": "database", "approved_value": "PostgreSQL", "actor": "alice"},
    ).json()
    verification = add_verification(db, project_id)
    file = add_file(db, verification.id)
    add_finding(
        db,
        verification.id,
        file.id,
        decision["id"],
        "database",
        "PostgreSQL",
        result="match",
        status="passed",
        actual="PostgreSQL",
    )

    assert db.query(AuditEvent).filter(AuditEvent.project_id == project_id).count() >= 2

    response = client.delete(f"/api/projects/{project_id}?actor=alice")
    assert response.status_code == 204

    for model in (
        Project,
        AgentRun,
        Recommendation,
        Decision,
        Verification,
        VerificationFile,
        Finding,
        AuditEvent,
    ):
        assert db.query(model).count() == 0, model.__name__


def test_recommendation_reject_and_history(client, db):
    project_id = create_project(client)["id"]
    run = add_run(db, project_id)
    rec = add_recommendation(db, run.id, project_id, "planner", "database", "PostgreSQL")
    add_recommendation(db, run.id, project_id, "researcher", "database", "MongoDB")

    got = client.get(f"/api/projects/{project_id}/recommendations")
    assert got.status_code == 200, got.text
    body = got.json()
    assert len(body["items"]) == 2
    assert body["conflicts"] == []

    bad_status = client.patch(
        f"/api/recommendations/{rec.id}",
        json={"status": "approved", "reason": "x", "actor": "alice"},
    )
    assert bad_status.status_code == 400

    no_reason = client.patch(
        f"/api/recommendations/{rec.id}",
        json={"status": "rejected", "actor": "alice"},
    )
    assert no_reason.status_code == 422

    missing = client.patch(
        "/api/recommendations/999999",
        json={"status": "rejected", "reason": "x", "actor": "alice"},
    )
    assert missing.status_code == 404

    ok = client.patch(
        f"/api/recommendations/{rec.id}",
        json={"status": "rejected", "reason": "not needed", "actor": "alice"},
    )
    assert ok.status_code == 200, ok.text
    assert ok.json()["status"] == "rejected"

    history = client.get(f"/api/projects/{project_id}/history").json()
    assert history[0]["action"] == "recommendation.rejected"
    assert history[0]["actor"] == "alice"


def test_decision_approve_and_change_sync(client, db):
    project_id = create_project(client)["id"]
    run = add_run(db, project_id)
    pg = add_recommendation(db, run.id, project_id, "planner", "database", " PostgreSQL ")
    mg = add_recommendation(db, run.id, project_id, "researcher", "database", "MongoDB")

    first = client.post(
        f"/api/projects/{project_id}/decisions",
        json={"category": "database", "approved_value": "postgresql", "actor": "alice"},
    )
    assert first.status_code == 200, first.text
    first_approved_at = first.json()["approved_at"]

    items = {item["id"]: item for item in client.get(f"/api/projects/{project_id}/recommendations").json()["items"]}
    assert items[pg.id]["status"] == "approved"
    assert items[mg.id]["status"] == "pending"

    second = client.post(
        f"/api/projects/{project_id}/decisions",
        json={"category": "database", "approved_value": "MongoDB", "actor": "bob"},
    )
    assert second.status_code == 200, second.text
    assert second.json()["approved_at"] >= first_approved_at

    items = {item["id"]: item for item in client.get(f"/api/projects/{project_id}/recommendations").json()["items"]}
    assert items[pg.id]["status"] == "pending"
    assert items[mg.id]["status"] == "approved"

    decisions = client.get(f"/api/projects/{project_id}/decisions").json()
    assert len(decisions) == 1
    assert decisions[0]["approved_value"] == "MongoDB"

    history = client.get(f"/api/projects/{project_id}/history").json()
    assert history[0]["action"] == "decision.approved"
    assert history[0]["details"]["created"] is False


def test_stats_no_data(client):
    project_id = create_project(client)["id"]
    stats = client.get(f"/api/projects/{project_id}/stats").json()
    assert stats == {
        "decisions": 0,
        "conflicts": 0,
        "open_findings": 0,
        "progress": 0,
        "latest_verification_id": None,
    }


def test_stats_mismatch(client, db):
    project_id = create_project(client)["id"]
    decision = client.post(
        f"/api/projects/{project_id}/decisions",
        json={"category": "database", "approved_value": "PostgreSQL", "actor": "alice"},
    ).json()
    verification = add_verification(db, project_id, created_at=datetime.now(timezone.utc) + timedelta(seconds=1))
    file = add_file(db, verification.id)
    add_finding(
        db,
        verification.id,
        file.id,
        decision["id"],
        "database",
        "PostgreSQL",
        result="mismatch",
        status="open",
        actual="MongoDB",
    )

    stats = client.get(f"/api/projects/{project_id}/stats").json()
    assert stats["decisions"] == 1
    assert stats["open_findings"] == 1
    assert stats["progress"] == 0
    assert stats["latest_verification_id"] == verification.id


def test_stats_match_ignores_file_without_key(client, db):
    project_id = create_project(client)["id"]
    decision = client.post(
        f"/api/projects/{project_id}/decisions",
        json={"category": "database", "approved_value": "PostgreSQL", "actor": "alice"},
    ).json()
    verification = add_verification(db, project_id, created_at=datetime.now(timezone.utc) + timedelta(seconds=1))
    file_with_key = add_file(db, verification.id, filename="with_key.json")
    add_file(db, verification.id, filename="without_key.json")
    add_finding(
        db,
        verification.id,
        file_with_key.id,
        decision["id"],
        "database",
        "PostgreSQL",
        result="match",
        status="passed",
        actual="PostgreSQL",
    )

    stats = client.get(f"/api/projects/{project_id}/stats").json()
    assert stats["decisions"] == 1
    assert stats["open_findings"] == 0
    assert stats["progress"] == 100
    assert stats["latest_verification_id"] == verification.id


def test_stats_outdated_verification(client, db):
    project_id = create_project(client)["id"]
    decision = client.post(
        f"/api/projects/{project_id}/decisions",
        json={"category": "database", "approved_value": "PostgreSQL", "actor": "alice"},
    ).json()
    verification = add_verification(db, project_id, created_at=datetime.now(timezone.utc) - timedelta(hours=1))
    file = add_file(db, verification.id)
    add_finding(
        db,
        verification.id,
        file.id,
        decision["id"],
        "database",
        "PostgreSQL",
        result="match",
        status="passed",
        actual="PostgreSQL",
    )

    stats = client.get(f"/api/projects/{project_id}/stats").json()
    assert stats["decisions"] == 1
    assert stats["open_findings"] == 0
    assert stats["progress"] == 0
    assert stats["latest_verification_id"] == verification.id
