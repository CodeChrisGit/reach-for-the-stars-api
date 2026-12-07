# API reference: Reach for the Stars API 1.0.0

Generated from `src/docs/openapi.yaml` by `npm run docs:api`. Base URL: `/api/v1`. Try every endpoint in Swagger UI at `/api/v1/docs/`.

Every error answers `{ "error": { "code": "...", "message": "..." } }`. "Login" means the header `Authorization: Bearer <token>`.

## Public

| Method | Path | What it does | Needs | Answers |
|---|---|---|---|---|
| GET | `/health` | Check API health | nothing | 200, 503 |
| GET | `/game-info` | Get game metadata | nothing | 200, 500 |
| GET | `/openapi.json` | Get the OpenAPI specification | nothing | 200, 500 |
| GET | `/docs/` | Open interactive API documentation | nothing | 200, 500 |

## Hub

| Method | Path | What it does | Needs | Answers |
|---|---|---|---|---|
| GET | `/results` | Get completed game results | X-Hub-Key | 200, 400, 401, 500 |

## Authentication

| Method | Path | What it does | Needs | Answers |
|---|---|---|---|---|
| POST | `/auth/register` | Register an account | nothing | 201, 400, 409, 500 |
| POST | `/auth/login` | Log in and receive a bearer token | nothing | 200, 400, 401, 500 |
| GET | `/auth/me` | Get the authenticated account | login | 200, 401, 500 |

## Users

| Method | Path | What it does | Needs | Answers |
|---|---|---|---|---|
| GET | `/users` | List users | login | 200, 401, 403, 500 |
| PATCH | `/users/{id}/role` | Change a user's role | login | 200, 400, 401, 403, 404, 409, 500 |

## Question Sets

| Method | Path | What it does | Needs | Answers |
|---|---|---|---|---|
| GET | `/question-sets` | List question sets | login | 200, 400, 401, 403, 500 |
| POST | `/question-sets` | Create a question set | login | 201, 400, 401, 403, 500 |
| GET | `/question-sets/{id}` | Get a question set | login | 200, 400, 401, 403, 404, 500 |
| PATCH | `/question-sets/{id}` | Update a question set | login | 200, 400, 401, 403, 404, 409, 500 |
| DELETE | `/question-sets/{id}` | Delete a question set | login | 204, 400, 401, 403, 404, 409, 500 |
| PUT | `/question-sets/{id}/cover` | Upload a question-set cover image | login | 200, 400, 401, 403, 404, 409, 413, 500 |

## Questions

| Method | Path | What it does | Needs | Answers |
|---|---|---|---|---|
| GET | `/question-sets/{id}/questions` | List questions in a question set | login | 200, 400, 401, 403, 404, 500 |
| POST | `/question-sets/{id}/questions` | Add a question to a question set | login | 201, 400, 401, 403, 404, 409, 500 |
| PATCH | `/question-sets/{id}/questions/{questionId}` | Update a question | login | 200, 400, 401, 403, 404, 409, 500 |
| DELETE | `/question-sets/{id}/questions/{questionId}` | Delete a question | login | 204, 400, 401, 403, 404, 409, 500 |

## Sessions

| Method | Path | What it does | Needs | Answers |
|---|---|---|---|---|
| POST | `/sessions` | Create a game session | login | 201, 400, 401, 403, 404, 409, 500 |
| GET | `/sessions/{code}` | Get a game session | nothing | 200, 400, 404, 500 |
| PATCH | `/sessions/{code}` | Start, close, or advance a game session | login | 200, 400, 401, 403, 404, 409, 500 |
| GET | `/sessions/{code}/players` | List players in a session | nothing | 200, 400, 404, 500 |
| POST | `/sessions/{code}/players` | Join a session as a player | login | 200, 201, 400, 401, 403, 404, 409, 500 |

## Gameplay

| Method | Path | What it does | Needs | Answers |
|---|---|---|---|---|
| GET | `/sessions/{code}/question` | Get the current question for the authenticated player | login | 200, 400, 401, 403, 404, 409, 500 |
| POST | `/sessions/{code}/answers` | Submit an answer to the current question | login | 200, 400, 401, 403, 404, 409, 500 |
| POST | `/sessions/{code}/chest` | Open a reward chest | login | 200, 400, 401, 403, 404, 409, 500 |
| GET | `/sessions/{code}/leaderboard` | Get session leaderboard | nothing | 200, 400, 404, 500 |

