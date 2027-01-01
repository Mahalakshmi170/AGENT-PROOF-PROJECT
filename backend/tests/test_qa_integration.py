import json

from app.services.conflicts import find_conflicts, normalise


def create_project(client, name="QA Project"):
    response = client.post(
        "/api/projects",
        json={"name": name, "description": "qa", "requirements": "qa requirements", "actor": "qa"},
    )
    assert response.status_code == 201, response.text
    return response.json()


def approve_all_decisions(client, project_id):
    for category, value in (
        ("database", "PostgreSQL"),
        ("backend", "FastAPI"),
        ("frontend", "React"),
    ):
        response = client.post(
            f"/api/projects/{project_id}/decisions",
            json={"category": category, "approved_value": value, "actor": "qa"},
        )
        assert response.status_code == 200, response.text


def upload_json(client, project_id, payload, actor="qa"):
    return client.post(
        f"/api/projects/{project_id}/verify",
        data={"actor": actor},
        files=[("files", ("config.json", json.dumps(payload).encode("utf-8"), "application/json"))],
    )


def test_normalise_handles_case_spaces_and_aliases():
    assert normalise("  PostgreSQL  ") == "postgresql"
    assert normalise("Postgres") == "postgresql"
    assert normalise("postgre sql") == "postgresql"
    assert normalise("Fast API") == "fastapi"
    assert normalise("Mongo DB") == "mongodb"
    assert normalise("ReactJS") == "react"


def test_find_conflicts_uses_normalised_values():
    same = [
        {"agent": "Planner", "category": "database", "value": "PostgreSQL", "status": "pending"},
        {"agent": "Researcher", "category": "database", "value": "postgres", "status": "pending"},
        {"agent": "Developer", "category": "database", "value": "postgre sql", "status": "pending"},
    ]
    assert find_conflicts(same) == []

    different = [
        {"agent": "Planner", "category": "database", "value": "PostgreSQL", "status": "pending"},
        {"agent": "Researcher", "category": "database", "value": "MongoDB", "status": "pending"},
        {"agent": "Developer", "category": "database", "value": "Mongo DB", "status": "pending"},
    ]
    conflicts = find_conflicts(different)
    assert len(conflicts) == 1
    assert conflicts[0]["category"] == "database"


def test_project_requirements_rejects_list_payload(client):
    response = client.post(
        "/api/projects",
        json={"name": "Bad requirements", "requirements": ["a", "b"], "actor": "qa"},
    )
    assert response.status_code == 422
    assert isinstance(response.json()["detail"], str)


def test_delete_project_requires_actor(client):
    project = create_project(client, "Delete actor")
    response = client.delete(f"/api/projects/{project['id']}")
    assert response.status_code == 422


def test_decision_rejects_unknown_category(client):
    project = create_project(client, "Bad category")
    response = client.post(
        f"/api/projects/{project['id']}/decisions",
        json={"category": "cache", "approved_value": "Redis", "actor": "qa"},
    )
    assert response.status_code == 422


def test_recommendations_missing_project_uses_detail_error(client):
    response = client.get("/api/projects/999999/recommendations")
    assert response.status_code == 404
    assert response.json() == {"detail": "Project not found"}


def test_verify_requires_all_three_decisions(client):
    project = create_project(client, "Partial decisions")
    response = client.post(
        f"/api/projects/{project['id']}/decisions",
        json={"category": "database", "approved_value": "PostgreSQL", "actor": "qa"},
    )
    assert response.status_code == 200, response.text

    response = upload_json(client, project["id"], {"database": "PostgreSQL"})
    assert response.status_code == 400
    assert "Approved decisions required" in response.json()["detail"]


def test_verify_rejects_non_object_json(client):
    project = create_project(client, "Non object")
    approve_all_decisions(client, project["id"])
    response = client.post(
        f"/api/projects/{project['id']}/verify",
        data={"actor": "qa"},
        files=[("files", ("config.json", b"[1,2,3]", "application/json"))],
    )
    assert response.status_code == 400
    assert "expected a JSON object" in response.json()["detail"]


def test_verify_requires_actor_form_field(client):
    project = create_project(client, "Missing actor")
    approve_all_decisions(client, project["id"])
    response = client.post(
        f"/api/projects/{project['id']}/verify",
        files=[("files", ("config.json", b'{"database":"PostgreSQL"}', "application/json"))],
    )
    assert response.status_code == 422


def test_finding_resolution_requires_note(client):
    response = client.patch("/api/findings/1", json={"actor": "qa"})
    assert response.status_code == 422
