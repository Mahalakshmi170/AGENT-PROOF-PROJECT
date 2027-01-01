# AgentProof API notes

Base URL: `http://localhost:8000`

Errors use `{"detail": "message"}`.

## Projects

### List projects

`GET /api/projects`

```bash
curl http://localhost:8000/api/projects
```

### Create project

`POST /api/projects`

```bash
curl -X POST http://localhost:8000/api/projects \
  -H "Content-Type: application/json" \
  -d '{"name":"Storefront","description":"E-commerce app","requirements":"Postgres + FastAPI + React","actor":"alice"}'
```

### Get project

`GET /api/projects/{project_id}`

```bash
curl http://localhost:8000/api/projects/1
```

### Update project

`PATCH /api/projects/{project_id}`

```bash
curl -X PATCH http://localhost:8000/api/projects/1 \
  -H "Content-Type: application/json" \
  -d '{"description":"Updated requirements","actor":"bob"}'
```

### Delete project

`DELETE /api/projects/{project_id}?actor={actor}`

```bash
curl -X DELETE "http://localhost:8000/api/projects/1?actor=alice"
```

## Recommendations

### List latest-run recommendations

`GET /api/projects/{project_id}/recommendations`

```bash
curl http://localhost:8000/api/projects/1/recommendations
```

### Reject recommendation

`PATCH /api/recommendations/{recommendation_id}`

```bash
curl -X PATCH http://localhost:8000/api/recommendations/7 \
  -H "Content-Type: application/json" \
  -d '{"status":"rejected","reason":"Too costly","actor":"alice"}'
```

## Decisions

### List decisions

`GET /api/projects/{project_id}/decisions`

```bash
curl http://localhost:8000/api/projects/1/decisions
```

### Approve or change decision

`POST /api/projects/{project_id}/decisions`

```bash
curl -X POST http://localhost:8000/api/projects/1/decisions \
  -H "Content-Type: application/json" \
  -d '{"category":"database","approved_value":"PostgreSQL","actor":"alice"}'
```

## History

### List project history

`GET /api/projects/{project_id}/history`

```bash
curl http://localhost:8000/api/projects/1/history
```

## Stats

### Get project stats

`GET /api/projects/{project_id}/stats`

```bash
curl http://localhost:8000/api/projects/1/stats
```
