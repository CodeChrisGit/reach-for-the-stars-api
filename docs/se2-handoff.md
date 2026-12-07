# SE2 handoff: building the Reach for the Stars frontend

## Connection

| Item | Value |
|---|---|
| Base URL (production) | https://reach-for-the-stars-api-k4pj.onrender.com/api/v1 |
| Base URL (local) | http://localhost:3001/api/v1 |
| Contract | Hub Contract v1.3; Swagger UI at `/docs/`, `src/docs/openapi.yaml` |
| CORS | Add the deployed frontend origin to Render's `CORS_ORIGINS` as a comma-separated value, for example `https://app.example.com,https://staging.example.com` |
| Login | Call `POST /auth/login`, store the returned bearer token securely, and send `Authorization: Bearer <token>`; on 401, clear the expired session and return to login |
| First request | Render's free web service may be sleeping; retry after a brief cold-start delay and show a loading state |

## Screens and the endpoints they use

| Screen | Endpoints |
|---|---|
| Login and registration | `POST /auth/register`, `POST /auth/login`, `GET /auth/me` |
| Question-set manager | `GET,POST /question-sets`, `GET,PATCH,DELETE /question-sets/{id}`, `GET,POST,PATCH,DELETE /question-sets/{id}/questions`, `PUT /question-sets/{id}/cover` |
| Lobby and host controls | `POST /sessions`, `GET,PATCH /sessions/{code}`, `GET /sessions/{code}/players` |
| Player join and gameplay | `POST /sessions/{code}/players`, `GET /sessions/{code}/question`, `POST /sessions/{code}/answers`, `POST /sessions/{code}/chest` |
| Leaderboard | `GET /sessions/{code}/leaderboard` |
| Admin and Hub | `GET /users`, `PATCH /users/{id}/role`, `GET /results` |

## Known limits and the SE2 backlog

1. High priority: build a responsive lobby and polling flow because the current API is request-based rather than WebSocket-based
2. High priority: add secure token expiry handling and role-aware navigation for HOST, PLAYER, and ADMIN
3. Medium priority: add upload previews and image error handling for question-set covers
4. Medium priority: add explicit timeout and reconnect states for independent player timers
5. Low priority: add offline or cached state for the free-service cold-start period
