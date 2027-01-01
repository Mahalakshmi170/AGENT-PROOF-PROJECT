import json

from app.models import Finding


def create_project(client, name="VerifyProject"):
    response = client.post(
        "/api/projects",
        json={"name": name, "description": "desc", "requirements": "Build an app", "actor": "alice"},
    )
    assert response.status_code == 201, response.text
    return response.json()


def approve_decisions(client, project_id, database="PostgreSQL", backend="FastAPI", frontend="React"):
    for category, value in (
        ("database", database),
        ("backend", backend),
        ("frontend", frontend),
    ):
        response = client.post(
            f"/api/projects/{project_id}/decisions",
            json={"category": category, "approved_value": value, "actor": "alice"},
        )
        assert response.status_code == 200, response.text


def upload(client, project_id, files, actor="alice"):
    return client.post(
        f"/api/projects/{project_id}/verify",
        data={"actor": actor},
        files=[("files", file_tuple) for file_tuple in files],
    )


def json_file(name, payload):
    return (name, json.dumps(payload).encode("utf-8"), "application/json")


def test_verify_match(client):
    project = create_project(client)
    approve_decisions(client, project["id"])
    response = upload(
        client,
        project["id"],
        [json_file("config.json", {"database": "PostgreSQL", "backend": "FastAPI", "frontend": "React"})],
    )
    assert response.status_code == 200, response.text
    body = response.json()
    assert body["passed"] is True
    assert body["outdated"] is False
    assert len(body["files"]) == 1
    assert len(body["findings"]) == 3
    assert {finding["result"] for finding in body["findings"]} == {"match"}
    assert {finding["status"] for finding in body["findings"]} == {"passed"}
    assert all(finding["line_number"] for finding in body["findings"])
    assert all(finding["snippet"] for finding in body["findings"])

    got = client.get(f"/api/verifications/{body['id']}")
    assert got.status_code == 200
    assert got.json()["id"] == body["id"]
    assert got.json()["passed"] is True


def test_verify_mismatch_and_missing(client):
    project = create_project(client)
    approve_decisions(client, project["id"])
    response = upload(
        client,
        project["id"],
        [json_file("partial.json", {"database": "MongoDB"})],
    )
    assert response.status_code == 200, response.text
    findings = {finding["category"]: finding for finding in response.json()["findings"]}
    assert findings["database"]["result"] == "mismatch"
    assert findings["database"]["actual"] == "MongoDB"
    assert findings["database"]["expected"] == "PostgreSQL"
    assert findings["database"]["status"] == "open"
    assert findings["backend"]["result"] == "missing"
    assert findings["backend"]["actual"] is None
    assert findings["frontend"]["result"] == "missing"
    assert response.json()["passed"] is False


def test_verify_invalid_json(client):
    project = create_project(client)
    approve_decisions(client, project["id"])
    response = upload(client, project["id"], [("bad.json", b"{not-json", "application/json")])
    assert response.status_code == 400
    assert "Invalid JSON" in response.json()["detail"]


def test_verify_multiple_files(client):
    project = create_project(client)
    approve_decisions(client, project["id"])
    response = upload(
        client,
        project["id"],
        [
            json_file("one.json", {"database": "PostgreSQL"}),
            json_file("two.json", {"backend": "FastAPI", "frontend": "React"}),
        ],
    )
    assert response.status_code == 200, response.text
    body = response.json()
    assert len(body["files"]) == 2
    assert len(body["findings"]) == 6
    assert {finding["filename"] for finding in body["findings"]} == {"one.json", "two.json"}


def test_verify_file_too_large(client):
    project = create_project(client)
    approve_decisions(client, project["id"])
    big = b'{"database":"' + b"a" * (1024 * 1024) + b'"}'
    response = upload(client, project["id"], [("big.json", big, "application/json")])
    assert response.status_code == 400
    assert "exceeds 1 MB" in response.json()["detail"]


def test_verify_requires_decisions(client):
    project = create_project(client)
    response = upload(
        client,
        project["id"],
        [json_file("config.json", {"database": "PostgreSQL", "backend": "FastAPI", "frontend": "React"})],
    )
    assert response.status_code == 400
    assert "No approved decisions" in response.json()["detail"]


def test_finding_resolution_keeps_result(client):
    project = create_project(client)
    approve_decisions(client, project["id"])
    verification = upload(
        client,
        project["id"],
        [json_file("config.json", {"database": "MongoDB", "backend": "FastAPI", "frontend": "React"})],
    ).json()
    finding = next(item for item in verification["findings"] if item["category"] == "database")

    listed = client.get(f"/api/projects/{project['id']}/findings")
    assert listed.status_code == 200
    assert any(item["id"] == finding["id"] for item in listed.json())

    resolved = client.patch(
        f"/api/findings/{finding['id']}",
        json={"note": "Resolved configuration mismatch", "actor": "alice"},
    )
    assert resolved.status_code == 200, resolved.text
    body = resolved.json()
    assert body["status"] == "resolved"
    assert body["result"] == "mismatch"
    assert body["resolution_note"] == "Resolved configuration mismatch"
    assert body["resolved_by"] == "alice"

    history = client.get(f"/api/projects/{project['id']}/history").json()
    assert history[0]["action"] == "finding.resolved"


def test_verification_outdated_after_decision_change(client):
    project = create_project(client)
    approve_decisions(client, project["id"])
    verification = upload(
        client,
        project["id"],
        [json_file("config.json", {"database": "PostgreSQL", "backend": "FastAPI", "frontend": "React"})],
    ).json()
    assert verification["outdated"] is False

    changed = client.post(
        f"/api/projects/{project['id']}/decisions",
        json={"category": "database", "approved_value": "MongoDB", "actor": "bob"},
    )
    assert changed.status_code == 200, changed.text

    got = client.get(f"/api/verifications/{verification['id']}").json()
    assert got["outdated"] is True


def test_project_findings_empty(client):
    project = create_project(client)
    response = client.get(f"/api/projects/{project['id']}/findings")
    assert response.status_code == 200
    assert response.json() == []


def test_finding_resolution_missing(client, db):
    project = create_project(client)
    approve_decisions(client, project["id"])
    upload(
        client,
        project["id"],
        [json_file("config.json", {"database": "PostgreSQL", "backend": "FastAPI", "frontend": "React"})],
    )
    assert db.query(Finding).count() == 3
    response = client.patch("/api/findings/999999", json={"note": "x", "actor": "alice"})
    assert response.status_code == 404
    assert response.json() == {"detail": "Finding not found"}
