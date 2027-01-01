from app.models import AgentRun, Recommendation


def create_project(client, name="AgentProject"):
    response = client.post(
        "/api/projects",
        json={"name": name, "description": "desc", "requirements": "Build an app", "actor": "alice"},
    )
    assert response.status_code == 201, response.text
    return response.json()


def test_agent_run_demo_mode_and_conflicts(client, db):
    project = create_project(client)

    response = client.post(f"/api/projects/{project['id']}/agents/run", json={"actor": "alice"})
    assert response.status_code == 200, response.text
    body = response.json()
    assert body["mode"] == "demo"
    run_id = body["run_id"]
    assert isinstance(run_id, int)

    run = db.query(AgentRun).filter(AgentRun.id == run_id).one()
    assert run.mode == "demo"
    assert run.project_id == project["id"]
    assert db.query(Recommendation).filter(Recommendation.run_id == run_id).count() == 9

    recommendations = client.get(f"/api/projects/{project['id']}/recommendations").json()
    assert len(recommendations["items"]) == 9
    assert {item["agent"] for item in recommendations["items"]} == {"Planner", "Researcher", "Developer"}
    assert {item["category"] for item in recommendations["items"]} == {"database", "backend", "frontend"}

    database_values = {item["value"] for item in recommendations["items"] if item["category"] == "database"}
    assert database_values == {"PostgreSQL", "MongoDB"}

    conflict_categories = {conflict["category"] for conflict in recommendations["conflicts"]}
    assert conflict_categories == {"database"}
    database_conflict = next(conflict for conflict in recommendations["conflicts"] if conflict["category"] == "database")
    conflict_values = {value["value"] for value in database_conflict["values"]}
    assert {"PostgreSQL", "MongoDB"} <= conflict_values


def test_agent_run_missing_project(client):
    response = client.post("/api/projects/999999/agents/run", json={"actor": "alice"})
    assert response.status_code == 404
    assert response.json() == {"detail": "Project not found"}
