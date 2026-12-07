# Reach for the Stars API
    
[![CS 313 check](https://github.com/CodeChrisGit/reach-for-the-stars-api/actions/workflows/check.yml/badge.svg)](https://github.com/CodeChrisGit/reach-for-the-stars-api/actions/workflows/check.yml)

Backend API for **Reach for the Stars**, a tournament game for the SorSU Bulan Campus library.
CS 313 Software Engineering 1, A.Y. 2026-2027.

- Developer: Chrisjay M. Bibat (CodeChrisGit), BSCS 3-1 
- Group and game concept: Group 5

This is my own build of my group's game concept. Every commit in this repository was made by me, with Git, on my own computer or in my own Codespace.

Live API:
https://reach-for-the-stars-api-k4pj.onrender.com/api/v1

Interactive API documentation: [Swagger UI at /docs/](https://reach-for-the-stars-api-k4pj.onrender.com/api/v1/docs/)

## Portfolio

- [Technical specification](docs/technical-spec.md)
- [Data dictionary](docs/data-dictionary.md)
- [API reference](docs/api-reference.md)
- [User guide](docs/user-guide.md)
- [SE2 handoff](docs/se2-handoff.md)
- [Architecture and data diagrams](docs/diagrams/)
- [Changelog](CHANGELOG.md)

## Tech stack

| Layer | Tool |
|---|---|
| Runtime | Node.js 22 LTS or newer |
| Web framework | Express 5 |
| Database | PostgreSQL 16 or newer |
| ORM and migrations | Sequelize 6 with sequelize-cli |

## Setup

```
git clone [repository-url]
cd [folder-name]
npm install
```

Copy `.env.example` to `.env`, then put your own PostgreSQL password in `DB_PASSWORD`.

```
npm run db:create     (first time only)
npm run db:migrate
npm run db:seed
npm run db:check
npm test
npm run dev
```

## Environment variables

| Key | Example | Purpose |
|---|---|---|
| NODE_ENV | development | Which config block to use |
| PORT | 3001 | Port the API listens on (the library assigns the final port at deployment) |
| DB_HOST | 127.0.0.1 | PostgreSQL host |
| DB_PORT | 5432 | PostgreSQL port |
| DB_NAME | your_game_slug | Database name: your game slug, with underscores |
| DB_USER | postgres | Database user |
| DB_PASSWORD | (your own) | Database password. Never commit this. |
| DATABASE_URL | (optional) | PostgreSQL connection string; when set, the five `DB_*` connection keys are not required. |
| DB_SSL | false | Set to `true` to require TLS for PostgreSQL connections. |
| HUB_API_KEY | dev-hub-key | Key the Library Game Hub sends to read results. The library gives the real one at deployment. |
| JWT_SECRET | (generated) | Secret used to sign login tokens. |
| CORS_ORIGINS | http://localhost:5173 | Comma-separated browser origins allowed to read API responses. |

`npm test` builds and seeds a separate `<DB_NAME>_test` database; it does not use
the development database. For a hosted start, `npm run start:render` runs pending
migrations, creates the configured admin account if needed, and starts the API
without loading demo seed data.

## Deploying to Render

The repository includes a [Render Blueprint](./render.yaml) that creates a free
Node.js web service and PostgreSQL database in the Singapore region.

1. Push the repository to GitHub.
2. In Render, choose **New > Blueprint** and connect this repository.
3. Set the `HUB_API_KEY`, `CORS_ORIGINS`, `ADMIN_SCHOOL_ID`, and
   `ADMIN_PASSWORD` environment variables when prompted.
4. Deploy the Blueprint. Render uses `npm ci`, then runs
   `npm run start:render`, which applies migrations and creates the admin
   account before starting the server.

The service health check is `/api/v1/health`; the deployed Swagger UI is at
[`/api/v1/docs/`](https://reach-for-the-stars-api-k4pj.onrender.com/api/v1/docs/).

## How to run the tests

Run all unit and HTTP tests:

```sh
npm test
```

Run the same suite with line, branch, function, and statement coverage:

```sh
npm run test:coverage
```

Jest recreates and seeds the separate test database before each run. Coverage is
reported in the terminal and saved under `coverage/`; it measures executed code,
not whether that code is correct.

## Endpoints (Hub Contract v1.2)

Base URL: `http://localhost:3001/api/v1`

| Method | Path | Purpose | Success |
|---|---|---|---|
| GET | /health | Is the API up and can it reach the database? | 200 (503 when the database is down) |
| GET | /game-info | Slug, name, group, developer, description, player limits, version | 200 |
| GET | /results | Finished games, every player, and the top 3. Needs the `X-Hub-Key` header. Optional `?since=` | 200 (401 without the key) |

## Demo accounts

After `npm run db:reset`, the seeded demo accounts use this password:

**Password:** `ReachfortheStars`

| Role | School ID |
|---|---|
| Admin | `2099-0099` |
| Host | `2099-0001` |
| Host | `2099-0002` |
| Player | `2099-1001` through `2099-1006` |

### Module 1: Question Sets 
| Method | Path | Purpose | Success |
|---|---|---|---|
| GET | /question-sets | List all question sets visible to the caller (Host or Admin) | 200 |
| POST | /question-sets | Create a new question set (Host/Admin only) | 201 |
| GET | /question-sets/{id} | Read a specific question set by its ID | 200 |
| PATCH | /question-sets/{id} | Update fields of a specific question set (Owner/Admin only) | 200 |
| DELETE | /question-sets/{id} | Delete a specific question set (Owner/Admin only) | 204 |

### Module 2: Game Sessions and Joining
| Method | Path | Purpose | Success |
|---|---|---|---|
| POST | /sessions | Start a new game session with a randomly generated 6-digit PIN (Host/Admin only) | 201 |
| GET | /sessions/{code} | Read game session details by its 6-digit join code | 200 |
| PATCH | /sessions/{code} | Change the game session status (e.g., LOBBY -> RUNNING -> CLOSED) | 200 |
| POST | /sessions/{code}/players | Join a game session or rejoin with the same seat (Any account) | 201 / 200 |
| GET | /sessions/{code}/players | List participants, nicknames, and current scores in a session | 200 |
| GET | /sessions/{code}/question | Read the caller's active question and choices (no correctness flags) | 200 |
| POST | /sessions/{code}/answers | Submit only `question_id` and `choice_id` (or `null` on timeout) | 200 |
| POST | /sessions/{code}/chest | Open a pending Mystery Chest with `chest_index` from 0 to 2 | 200 |
| GET | /sessions/{code}/leaderboard?limit=10 | View live or final competition-ranked scores | 200 |

Gameplay requests use server timestamps. An answer is accepted once per player/question; a
question timeout, wrong answer, or duplicate submission is evaluated by the API, not by client
timestamps or score fields. The round runs for the session's `duration_sec` (300 seconds by
default), and each player progresses independently with their own question timer.

Correct answers earn one star, or two while Double Star is active. A fifth consecutive correct
answer pauses the player's next question until a Mystery Chest is opened. A wrong answer or
timeout removes one star (never below zero) and resets the streak unless a Protection Card is
consumed. The leaderboard orders by stars, correct answers, then average correct-answer time;
equal values share a competition rank (1, 1, 3).

## What "completed" means in my game

A player completed the game when they answered every question of the session's question set
(number of answers = number of questions). A timeout counts as an answer. Players who stopped
early get `completed: false` and `rank: null` in `/results`; the gameplay leaderboard includes
all seated players.

## Tables

## Database Schema

| Table | Purpose |
| :--- | :--- |
| `users` | Hosts and players' accounts, with a role (HOST or PLAYER), per Design Change Notice 01 |
| `question_sets` | A host's reusable set of questions |
| `questions` | Questions of a set, with position and time limit |
| `choices` | Answer options of a question; one is correct |
| `sessions` | One hosted game: join code, status, timer |
| `session_players` | A user's seat in a session, with stars and streaks; UNIQUE (session_id, user_id) |
| `answers` | One player's answer to one question |
| `chest_offers` | A Mystery Chest earned on a 5-streak |
| `chest_slots` | The three rewards inside a chest offer |

## Database scripts

| Command | What it does |
|---|---|
| npm run db:migrate | Runs migrations that have not run yet |
| npm run db:migrate:status | Lists every migration as up or down |
| npm run db:seed | Loads the seed data |
| npm run db:check | Counts the rows in every table |
| npm run db:reset | Empties the database, rebuilds every table and reloads the seed data |
| npm run check | Runs the same automatic check that GitHub runs after every push |


