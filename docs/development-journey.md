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

## M6 · The SE1 portfolio and the release

## M7 · The Test Report
