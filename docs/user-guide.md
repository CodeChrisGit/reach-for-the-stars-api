# User guide: Reach for the Stars API

How each kind of user works with the API. Base URL: `https://reach-for-the-stars-api-k4pj.onrender.com/api/v1`. Every endpoint can be tried in Swagger UI at `/api/v1/docs/`.

## Players

1. Send `POST /auth/register` with `school_id`, `username`, `password`, `full_name`, `email`, and optional `role`. A new account normally returns 201.
2. Send `POST /auth/login` with `school_id` and `password`. Keep the returned bearer token and send `Authorization: Bearer <token>` for protected player requests.
3. Send `POST /sessions/{code}/players` with the join code. Send the same request again to rejoin an existing seat; it returns 200 rather than creating a duplicate.
4. Get `GET /sessions/{code}/question`, submit `POST /sessions/{code}/answers` with `question_id` and `choice_id` or `null`, and open an offered chest with `POST /sessions/{code}/chest`.
5. Send `GET /sessions/{code}/leaderboard?limit=10` to view competition-ranked scores.

A player counts as completed when an answer exists for every question in the question set. A timeout counts as an answer. Stopping early leaves `completed: false`, and finished `/results` entries use `rank: null`.

## Hosts

1. Log in as HOST or ADMIN. Create a question set with `POST /question-sets`, then add questions and choices through `POST /question-sets/{id}/questions`.
2. Start a session with `POST /sessions` and share the generated six-digit join code. Hosts and administrators may inspect public session and player details.
3. Advance or close the session with `PATCH /sessions/{code}`. Gameplay answers, timers, scoring, completion, and leaderboard results are calculated by the API.

## Admins

Administrators can list accounts with `GET /users` and change roles with `PATCH /users/{id}/role`. On a new Render deployment, set `ADMIN_SCHOOL_ID` and `ADMIN_PASSWORD`; `npm run start:render` creates or updates the configured admin account.

## The Library Game Hub

Send `GET /results` with `X-Hub-Key: <HUB_API_KEY>`. Optional `?since=<ISO timestamp>` returns finished games updated since that time. Each result includes the game, every participant, completion and rank information, and the top three entries.

## When something goes wrong

Every error is JSON in the form `{ "error": { "code": "...", "message": "..." } }`. Common codes include `AUTH_REQUIRED` or `INVALID_TOKEN` for a missing or invalid bearer token, `FORBIDDEN` for the wrong role, `VALIDATION_ERROR` for bad input, `NOT_FOUND` for missing resources, `DUPLICATE_ENTRY` or `JOIN_CODE_USED` for conflicts, and `HUB_KEY_REQUIRED` or `HUB_KEY_INVALID` for Hub authentication. Swagger UI is the quickest way to inspect required headers and request schemas.
