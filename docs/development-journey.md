# Development journey: Reach for the Stars API

Student: Chrisjay M. Bibat · Section: 3-1 · Group: Group 5

One entry per milestone, written the week you did it. Newest at the bottom.

## M1 · Accounts, passwords and tokens
- Dates worked: Nov 15 to Nov 17, 2026 · Time spent: 6 hours

- Goal: Implement secure user registration, bcrypt password hashing, JWT authentication, and Role-Based Access Control (RBAC) with admin restrictions.

- What I built: Installed the Weeks 12–18 kit, added user password migration and demo password seeder files, implemented auth.  validator.js, auth.service.js, auth.controller.js, and user.routes.js supporting endpoints for /auth/register, /auth/login, /auth/me, GET /users, and PATCH /users/:id/role.
- Evidence: [pull request link] · [two or three commit hashes]

- Problem I hit: Encountered column existence conflicts during database migration because the Week 10 users table migration already defined password_hash, and initial login attempts returned 401 errors due to unseeded test accounts.

- How I solved it: Adjusted the migration to cleanly use changeColumn for password_hash to match the STRING(60) and allowNull: true requirements, and updated the seeder file paths to correctly reference src/utils/password for hashing demo credentials.

- Decision I made and why: Enforced that registration always defaults users to the PLAYER role by omitting role rules in the registration validator, preventing unauthorized elevation of privileges during sign-up. Cost: Requires explicit admin action via /users/:id/role to promote users.

- Changes to my design set: Updated the users table schema constraints to allow ADMIN roles in the role check constraint alongside PLAYER and HOST.

- What I would explain to a classmate: Authentication verifies who you are via login and JWT tokens (answering with a 401 if unknown), whereas authorization (RBAC) checks what you are allowed to do based on your assigned role (answering with a 403 if you lack permissions like an admin route).

## M2 · The question bank

- Dates worked: Nov 17, 2026
- Goal: Build a question bank that can be searched and paged, with nested questions, choices, and safe cover uploads.
- What I built: Added page/limit envelopes, allow-listed sorting, bound `ILIKE` search, question/choice associations, nested question routes, a cover-picture migration, and a Postman Question bank folder.
- Problem I hit: The database already had question and choice tables, but the API had no models or nested routes for managing them.
- How I solved it: Added Sequelize models and associations, then put question/choice writes in transactions. The question-set row is locked while content changes and while a game starts, so server-assigned positions stay unique and a used set cannot be edited concurrently.
- Decision I made and why: Only the owner (or an admin) can change a set, and any set referenced by a game is frozen. This keeps the questions and answers consistent with a game already in progress or recorded.
- Changes to my design set: Added a nullable `picture` field to question sets and serve uploaded covers under `/uploads`.
- What I would explain to a classmate: Offset pagination computes `(page - 1) * limit`; a sort column must come from an allow-list because SQL identifiers cannot be parameterized, while search text is safely treated as a value. Eager loading retrieves a set and its questions/choices together instead of issuing a query for each row. Creating or replacing a question and its choices runs in one transaction, so either every row saves or none do. Uploads accept PNG/JPEG content up to 1 MB and are assigned server-generated filenames, so a client cannot choose the saved file name.

## M3 · Gameplay

- What I built: Added per-player question progression and server-side timers, transactional answer evaluation, star/streak and single-use buff rules, hidden server-generated Mystery Chest rewards, and competition-ranked leaderboards. Game sessions now start a bounded round timer; expired questions time out on reconnect, and expired rounds close before accepting another answer.
- Decision I made and why: A player completes the game after one recorded answer (including a timeout) for every question. The leaderboard ranks by stars, correct answers, and average correct-answer time; `/results` uses the same tie-breaks while assigning ranks only to completed players.
- What I would explain to a classmate: The browser submits only the question and choice identifiers. The API locks the session and player rows, measures elapsed time itself, records the answer and score atomically, and never includes `is_correct` in the question response.

## M4 · Automated tests and server preparation

- Dates worked: Nov 29, 2026
- Goal: Build a repeatable test suite that protects the API and prepare a safe hosted start.
- What I built: Added unit coverage for scoring boundaries, login failure parity, and rejecting answers from players without seats. Added Supertest coverage for authentication, users, question sets, questions, sessions/gameplay, and Hub results, including structured error codes. Configured Jest to recreate a dedicated `_test` database, added CORS and Helmet middleware, PostgreSQL URL/TLS configuration, and a Render start command.
- Evidence: `npm test` passes 62 tests; `npm run test:coverage` reports 79.28% line coverage.
- Problem I hit: The CORS test failed because the app did not install CORS middleware, and the test suite did not yet have API tests for the feature modules.
- How I solved it: Added an origin allowlist and security headers, then tested both successful requests and important failures through Supertest. Jest now runs the existing global database setup against the test database.
- Decision I made and why: Test cases create unique account and question-set data rather than relying on fixed auto-increment IDs, so reruns do not depend on database history.
- What I would explain to a classmate: Unit tests isolate business rules with mocked repositories; HTTP tests send real requests through Express to the separately seeded test database. Coverage reports what ran, not whether the behavior is correct.

## M5 · API documentation and deployment
- Dates worked: Dec 7 to Dec 8, 2026
- Goal: Publish complete API documentation and deploy the service as a repeatable hosted application.
- What I built: Replaced the starter API specification with a complete OpenAPI 3.0.3 document, exposed it at `GET /api/v1/openapi.json`, and mounted Swagger UI at `GET /api/v1/docs/`. Documented public endpoints, authentication, role-based administration, question sets and questions, sessions, gameplay, leaderboards, and Hub results. Added a Render Blueprint with a Node web service, PostgreSQL database, health check, environment variables, TLS, and the hosted start command `npm run start:render`.
- Evidence: The live API is at `https://reach-for-the-stars-api-k4pj.onrender.com/api/v1`; Swagger UI is at `https://reach-for-the-stars-api-k4pj.onrender.com/api/v1/docs/`; the OpenAPI document is at `/api/v1/openapi.json`; and `/api/v1/health` is the Render health endpoint. The API documentation test validates summaries and responses for at least 15 operations.
- Problem I hit: A successful server start can still leave the API unusable if migrations, the admin account, database TLS, or public route ordering are misconfigured. Documentation can also become stale if it is separate from the implementation.
- How I solved it: Put `/health`, `/game-info`, `/openapi.json`, and `/docs` before the JWT `currentUser` middleware, while protected route modules remain behind authentication and role guards. The Render start command applies migrations, creates or updates the configured admin, and then starts Node. The README and CI check keep the live URL and documentation routes visible.
- Decision I made and why: Keep one versioned base URL (`/api/v1`) and serve machine-readable OpenAPI directly from the running application. This lets the Library Game Hub, Swagger UI, and other consumers use the same deployed contract instead of maintaining a separate hand-written copy.
- What I would explain to a classmate: OpenAPI describes the HTTP contract, Swagger UI renders that contract for browser-based testing, and deployment automation reproduces the database and server configuration. Health, game metadata, and docs are public; gameplay and account-management routes are protected according to JWT identity and role.

## M6 · The SE1 portfolio and the release
- Dates worked: Dec 8, 2026
- Goal: Assemble the final SE1 portfolio and prepare the release as one complete, understandable, and reusable submission.
- What I built: Updated the project README and changelog, completed the technical specification, user guide, API reference, data dictionary, SE2 handoff, and development journey, and aligned the architecture diagrams with the implemented Express application and PostgreSQL schema. Added release documentation for the live Render deployment, Swagger UI, API base URL, roles, configuration, and known limits. Organized the portfolio so a reviewer can move from the system overview to the technical design, database, endpoints, diagrams, tests, and deployment.
- Evidence: The release includes the live API at `https://reach-for-the-stars-api-k4pj.onrender.com/api/v1`, Swagger UI at `/api/v1/docs/`, generated API and database references, the [SE2 handoff](se2-handoff.md), technical specification, user guide, development journey, changelog, and deployment/aligned system diagrams.
- Problem I hit: Some documentation and diagrams described earlier designs rather than the final implementation, and the portfolio could not be used as a reliable handoff if it mixed planned behavior with delivered behavior.
- How I solved it: Rechecked the final routes, models, migrations, middleware, services, and test setup before writing or updating each artifact. Used the migrations and OpenAPI document as the source of truth for the data and HTTP contracts, and updated the diagrams to show only implemented actors, layers, entities, relationships, and gameplay branches.
- Decision I made and why: Kept the portfolio in `docs/` and generated API/database references from repository scripts rather than maintaining completely separate copies. This keeps the release documentation close to the code and makes future updates repeatable with `npm run docs:api` and `npm run docs:dictionary`.
- What I would explain to a classmate: A release is more than working code. The portfolio explains the product's purpose, design decisions, use of security and transactions, deployment process, limitations, and evidence. It also gives the SE2 team a clear contract and first-request instructions, so another developer can continue from the same architecture instead of guessing how the API works.

## M7 · The Test Report

- Dates worked: Dec 17, 2026
- Goal: Make the Postman demo repeatable from registration through a completed game, and verify the collection.
- What I built: Updated the Live Render demo flow to register and promote a host, create a question set with a correct answer, register a player, and run a one-question game through the final leaderboard. The collection saves generated credentials, tokens, and IDs in the active Postman environment.
- AI assistance: Used the Copilot SDK AI assistant in VS Code to help update and debug the Postman collection and environment, including replacing a failing pre-seeded player login with a registration flow.
- Evidence: Newman 6.2.3 ran the full collection against the local test API: 42 requests, 64 assertions, and 0 failures. The live Render health endpoint returned `ok` with the database `up`; the authenticated collection was not run against Render.
- Problem I hit: The configured demo player login returned `INVALID_CREDENTIALS` on Render.
- How I solved it: Registered a demo player with generated unique credentials, then used the returned account to log in and complete the game.
- Decision I made and why: Generate demo credentials at run time and capture them in the active environment rather than rely on a pre-seeded player account. This avoids requiring manual IDs and passwords in the exported environment.
- What I would explain to a classmate: Postman scripts can pass data from one request to the next by saving response values into environment variables. Newman can then run and verify the full API flow repeatably against a local test API.
