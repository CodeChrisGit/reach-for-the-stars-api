# Technical specification: Reach for the Stars API

Version 1.0.0, SE1 final build. Developer: Chrisjay M. Bibat (CodeChrisGit), BSCS 3-1. Group: 5.

## 1. Purpose and scope

Reach for the Stars is a library-hosted multiplayer trivia tournament. Players join a live game, answer individual question timers, earn or lose stars, use streak rewards, and compete on a final leaderboard. Hosts prepare question sets and control the session. The Library Game Hub reads finished-game results through `/api/v1/results`.

SE1 implements the REST API, persistence, authentication, authorization, gameplay rules, documentation, and deployment. SE2 will add the browser or mobile frontend that consumes this contract.

## 2. Architecture

![Architecture](diagrams/architecture.png)

An incoming HTTP request passes through Helmet, CORS, JSON parsing, logging, and route-specific validation. The route calls a controller, which delegates business work to a service. Services use repositories to read or change Sequelize models and PostgreSQL. Middleware supplies authentication and authorization context. Errors pass through a shared handler that returns the JSON error shape `{ "error": { "code": "...", "message": "..." } }`.

| Layer | Folder | Responsibility | Never |
|---|---|---|---|
| Routes | `src/routes` | Map HTTP methods and paths to controllers | Contain no database or gameplay rules |
| Validators | `src/validators` | Validate and normalize request input | Perform no persistence |
| Controllers | `src/controllers` | Translate requests and responses | Implement no domain rules |
| Services | `src/services` | Enforce authentication, gameplay, and workflow rules | Read SQL directly |
| Repositories | `src/repositories` | Execute Sequelize and PostgreSQL operations | Own no scoring or authorization policy |
| Models | `src/models` | Define associations and persisted fields | Validate HTTP input |

## 3. Data

The database has nine application tables. See [the data dictionary](data-dictionary.md) for generated types and column descriptions.

![ERD](diagrams/erd.png)

Foreign keys cascade or restrict deletes according to ownership: for example, deleting a question set removes its questions and choices, while deleting a user is restricted when that user has player seats. Unique constraints prevent duplicate seats, nicknames within a session, answer submissions, question positions, choice positions, and chest slots. CHECK constraints enforce valid roles and statuses, positive question timers, valid chest slots, and non-negative stars. The migration files in `db/migrations/` are the source of these rules.

## 4. Security

| Concern | Decision |
|---|---|
| Passwords | bcrypt with cost factor 10; only password hashes are stored |
| Login and tokens | HS256 JWT signed with `JWT_SECRET`; default expiry is one hour |
| Roles | HOST and PLAYER roles are constrained in the database and checked by middleware |
| Input | Express validators return 400 responses for malformed or missing fields |
| Your game's trust boundary | The server owns scoring, timers, completion, streaks, and reward state; clients cannot submit trusted score fields |
| Browsers (CORS) | Helmet and a comma-separated `CORS_ORIGINS` allowlist control browser access |
| The Hub | `/results` requires the private `X-Hub-Key` header and never exposes player credentials |

## 5. Quality

The suite contains 19 Jest suites and 65 passing tests, covering unit and HTTP behavior. The latest coverage run reports 78.53% statements, 60.03% branches, 76.66% functions, and 80.49% lines. Postman collection files and fixtures are kept for request and upload testing; the GitHub check workflow runs the repository's automated contract and setup check after every push.

## 6. Deployment

Render hosts the Node.js web service and PostgreSQL database in the Singapore region. `npm run start:render` applies migrations, creates the configured admin account when needed, and starts `src/server.js`. The live API is `https://reach-for-the-stars-api-k4pj.onrender.com/api/v1`, and Swagger UI is at `/api/v1/docs/`. The free Render plan may spin down or suspend the service during inactivity and imposes usage limits.

## 7. Decisions and their reasons

| Decision | Reason | Alternative not taken |
|---|---|---|
| Express and PostgreSQL | The course and deployment environment support Node.js and relational data well | A different framework or NoSQL database |
| Sequelize migrations | Migrations make schema changes reviewable and repeatable | Manual SQL schema setup |
| JWT bearer authentication | Stateless tokens suit REST clients and the SE2 frontend | Session cookies or server-side session state |
| Server-owned gameplay state | The API prevents clients from fabricating stars, timers, or correctness | Trusting client-supplied scores |
| Database constraints | Unique and CHECK constraints protect critical invariants outside application code | Application-only validation |
| Render Blueprint | One versioned deployment configuration creates the web service and database consistently | Fully manual dashboard setup |
