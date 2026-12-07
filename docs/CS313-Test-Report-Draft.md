# CS 313 Software Engineering 1 — Test Report
## Reach for the Stars API · Weeks 12–18 · Individual

> **Draft from repository and automated-test evidence.** The automated results below were run locally on December 6, 2026. Manual Postman trials, browser/curl captures, screenshots, the latest GitHub Actions run, and live Render smoke tests were not performed for this draft. Do not submit it as final until you complete those checks, add your own screenshots, and confirm the build/commit details.

## 1 · Build information

| Field | Value |
|---|---|
| Student | Chrisjay M. Bibat (repository README; confirm before submission) |
| Section | BSCS 3-1 (repository README; confirm before submission) |
| Group and game | Group 5 — Reach for the Stars |
| GitHub username | CodeChrisGit |
| Repository | https://github.com/CodeChrisGit/reach-for-the-stars-api |
| Release tested | `1.0.0` (`package.json`; Git tag not verified) |
| Commit tested | **Not captured.** Record with `git rev-parse --short HEAD` after confirming the submitted tree. |
| Local API | `http://localhost:3001/api/v1` |
| Live API | `https://reach-for-the-stars-api-k4pj.onrender.com/api/v1` (from README; live status not checked) |
| Date tested | December 6, 2026 |
| Node.js | `v24.21.0` |
| PostgreSQL CLI | `psql` is not available in this command environment; server version not captured. CI is configured for PostgreSQL 16. |

## 2 · Test plan

### 2.1 Scope

The local checks covered the API's Jest unit and HTTP suites, the Week 12 Newman collection, and the repository's declared routes and OpenAPI contract. The collection exercised accounts, question sets and nested questions, sessions, joining, a complete game, and results; Jest reported 65 passing tests across 19 suites. I did not perform separate manual Postman trials, Swagger “Try it out,” browser/curl security checks, live Render smoke tests, load testing, or frontend tests for this report.

### 2.2 Tools and environments

| # | Tool | Version | Environment | Use / status |
|---:|---|---|---|---|
| 1 | Postman manual | Not recorded | Not run for this report | Manual endpoint-by-endpoint checks remain to be done. |
| 2 | Newman | Version not recorded | Local API at `localhost:3001/api/v1` | Ran the Week 12 collection: 117 requests, 172 assertions, 0 failures. |
| 3 | Jest | Manifest range `^30.5.2` | Local test environment and test database | Ran unit and API suites: 19 suites, 65 tests, all passed. |
| 4 | Supertest | Manifest range `^7.3.2` | API tests against the test database | HTTP request/response coverage across 8 API test files. |
| 5 | Jest coverage | Same Jest installation | Test database | `npm run test:coverage`; 78.53% statements, 60.03% branches, 76.66% functions, 80.49% lines. |
| 6 | Swagger UI | `swagger-ui-express` manifest range `^5.0.1` | `/api/v1/docs/` route; manual browser trial not run | API tests check OpenAPI output and that Swagger UI is served. |
| 7 | Browser and curl | Not recorded | Not run for this report | CORS is covered by automated HTTP tests; terminal/browser evidence is still needed. |
| 8 | GitHub Actions; Render | Workflow config uses Node 22 and PostgreSQL 16; deployment configured on Render free plan | External results not checked | Workflow and live URL are documented; latest action result and live smoke test remain unverified. |

The test setup sets `NODE_ENV=test`, uses a separate database named `<DB_NAME>_test` (or `<DATABASE_NAME>_test` when configured with a URL), and rebuilds it from migrations and seeders before the suite. This protects development data and gives tests repeatable starting rows.

### 2.3 Test accounts

School IDs and roles only; no passwords are included.

| School ID | Role / use |
|---|---|
| `2099-0099` | Seeded ADMIN |
| `2099-0001` | Seeded HOST |
| `2099-0002` | Seeded HOST; used as a distinct non-owner host |
| `2099-1001`–`2099-1006` | Seeded PLAYER accounts |
| `2099-9999` | Collection registration account; registered or already present as PLAYER, then promoted to HOST by the collection |

Confirm these seeded accounts are present in the database/environment used for any screenshots. The collection's registration test tolerates a duplicate registration so it can be re-run against a database where the account already exists.

## 3 · Manual tests with Postman (tool 1)

The scenarios below map to the collection, routes, and automated tests. **They are a manual execution checklist, not claimed manual results.** “Actual” and “Pass?” remain pending until run and recorded in Postman. Use your own database and screenshots.

| ID | Request / behavior | As whom | Input or condition | Expected | Actual / Pass? |
|---|---|---|---|---|---|
| TC-01 | `POST /auth/register` | No token | New school ID; request asks for ADMIN | 201; forced PLAYER; no password hash returned | Not manually run / — |
| TC-02 | `POST /auth/register` | No token | Duplicate school ID | 409 with structured conflict | Not manually run / — |
| TC-03 | `POST /auth/register` | No token | Duplicate email | 409 with structured conflict | Not manually run / — |
| TC-04 | `POST /auth/register` | No token | Weak/invalid password | 400 validation error | Not manually run / — |
| TC-05 | `POST /auth/login` | No token | Wrong password and unknown school ID | Both 401 with identical `INVALID_CREDENTIALS` error | Not manually run / — |
| TC-06 | `POST /auth/login` | No token | Valid seeded account | 200 with Bearer token and expected role | Not manually run / — |
| TC-07 | `GET /auth/me` | No token | Missing Authorization header | 401 | Not manually run / — |
| TC-08 | `GET /auth/me` | Signed-in user | Valid token | 200 with that account; altered token gets 401 | Not manually run / — |
| TC-09 | `GET /users` | PLAYER | Valid player token | 403 | Not manually run / — |
| TC-10 | `GET /users` | ADMIN | Valid admin token | 200; users listed without password hashes | Not manually run / — |
| TC-11 | `PATCH /users/{id}/role` | ADMIN | Change a player to HOST | 200; returned role is HOST | Not manually run / — |
| TC-12 | `PATCH /users/{id}/role` | ADMIN | Invalid role; then change own role | 400 for invalid role; 409 `CANNOT_CHANGE_OWN_ROLE` for self | Not manually run / — |
| TC-13 | `GET /question-sets` | HOST | Page, limit, sort, search | 200 with pagination envelope | Not manually run / — |
| TC-14 | `GET /question-sets` | HOST | Unsupported sort field | 400 validation error | Not manually run / — |
| TC-15 | `POST /question-sets` | HOST | Valid title and optional fields | 201; set belongs to host | Not manually run / — |
| TC-16 | `POST /question-sets` | HOST | Title shorter than minimum | 400 validation error | Not manually run / — |
| TC-17 | `GET /question-sets/{id}?include=questions` | Owner | Set with questions and choices | 200; included questions/choices | Not manually run / — |
| TC-18 | `POST /question-sets/{id}/questions` | Owner | Question with exactly one correct choice | 201 | Not manually run / — |
| TC-19 | `POST /question-sets/{id}/questions` | Owner | Two correct choices | 400 validation error | Not manually run / — |
| TC-20 | `PATCH /question-sets/{id}` | Owner | Valid field change | 200; changed value returned | Not manually run / — |
| TC-21 | `PATCH /question-sets/{id}` | Different HOST | Edit another host's private set | 403 | Not manually run / — |
| TC-22 | `DELETE /question-sets/{id}` | Owner | Delete an unused set | 204 | Not manually run / — |
| TC-23 | `PUT /question-sets/{id}/cover` | Owner | Valid PNG/JPEG, invalid file, oversized file | 200; 400 for wrong type; 413 above 1 MB | Not manually run / — |
| TC-24 | `POST /sessions` | HOST | Owned question set | 201; six-digit join code | Not manually run / — |
| TC-25 | `GET /sessions/{code}` | Signed-in user | Invalid-format code and unknown valid code | 400 for invalid code; 404 for unknown session | Not manually run / — |
| TC-26 | `POST /sessions/{code}/players` | PLAYER | Join, then same player rejoins | 201 first time, 200 rejoin with same seat | Not manually run / — |
| TC-27 | `POST /sessions/{code}/players` | Another PLAYER | Nickname already used | 409 `NICKNAME_TAKEN` | Not manually run / — |
| TC-28 | `GET /sessions/{code}/players` | Signed-in user | Existing session | 200 with seated players and scores | Not manually run / — |
| TC-29 | `PATCH /sessions/{code}` | HOST | Start a ready session | 200; status becomes RUNNING | Not manually run / — |
| TC-30 | `GET /sessions/{code}/question` | Seated PLAYER | Active session | 200; choices contain no correctness flags | Not manually run / — |
| TC-31 | `POST /sessions/{code}/answers` | Seated PLAYER | Correct answer | 200; answer and score returned | Not manually run / — |
| TC-32 | `POST /sessions/{code}/answers` | Seated PLAYER | Submit same question twice | 409 `ALREADY_ANSWERED` | Not manually run / — |
| TC-33 | `PATCH /sessions/{code}` | HOST | Advance to next question; attempt a skip | Next position succeeds; skip conflicts | Not manually run / — |
| TC-34 | `POST /sessions/{code}/chest` | Seated PLAYER | Open pending chest with slot index 0–2 | 200 with reward; invalid index rejected | Not manually run / — |
| TC-35 | `GET /sessions/{code}/leaderboard` | Signed-in user | Active or finished game | 200 with competition-ranked scores | Not manually run / — |
| TC-36 | `GET /results` | Hub caller | No `X-Hub-Key` | 401 `HUB_KEY_REQUIRED` | Not manually run / — |
| TC-37 | `GET /results` | Hub caller | Correct `X-Hub-Key` | 200 with completed games and ranks | Not manually run / — |

Evidence still required: screenshots S3.1–S3.3 showing one 201 response, one 4xx response with its error body, and both first join and rejoin responses.

## 4 · The whole collection: Runner and Newman (tool 2)

Ran:

```text
npx newman run "postman/Reach for the Stars - Week 12.postman_collection (1).json"
```

The API was already running locally at `http://localhost:3001/api/v1`. This verification did not run `npm run db:reset` first; the collection was run against the available local database.

| Collection folder | Requests | Assertions | Failed |
|---|---:|---:|---:|
| Log in (run this folder first) | Included in total | Included in total | 0 overall |
| Accounts | Included in total | Included in total | 0 overall |
| Module 1: Question Sets | Included in total | Included in total | 0 overall |
| Module 2: Sessions and Joining | Included in total | Included in total | 0 overall |
| Question bank | Included in total | Included in total | 0 overall |
| Play a whole game | Included in total | Included in total | 0 overall |
| **Total** | **117** | **172** | **0** |

Newman reported one iteration and a total duration of about 17.8 seconds. Per-folder counts were not captured in the terminal output; use a Postman Runner export or Newman JSON reporter if the rubric requires those exact counts.

Example test added to the collection to support repeat runs:

```javascript
pm.test("registered player ID is available", function () {
  pm.expect(registeredUser).to.exist;
});
```

This checks that the account used by later role-change requests was found in the admin account list. When registration returns a duplicate conflict on a repeat run, the collection reads the existing account ID rather than continuing with a blank ID. Add screenshots S4.1 (Postman Runner) and S4.2 (terminal summary) from your own screen.

## 5 · Unit tests with Jest (tool 3)

The repository has 11 unit-test files. `npm test` and `npm run test:coverage` each reported 19 suites and 65 passing tests total; Jest parameterized cases count individually. The table summarizes the unit files and their coverage focus.

| File | Test focus / function | Mocked dependencies | Input → expected |
|---|---|---|---|
| `tests/unit/auth.service.test.js` | Login credential failure behavior | Password, token, user repository | Known/unknown school IDs with wrong password → identical 401 `INVALID_CREDENTIALS` |
| `tests/unit/env.config.test.js` | Environment configuration | Environment variables/module loading | Database URL and test mode → URL-derived `_test` database and TLS setting |
| `tests/unit/example.results.service.test.js` | Results ranking/completion | None noted in test file | Tied scores → competition ranks; incomplete player → no rank |
| `tests/unit/gameplay.service.test.js` | Question serving, answer scoring, timers, chests, conflicts | Models and gameplay repository | Seated/outsider players; correct/wrong/late/repeated answers; active/expired timer and chest effects |
| `tests/unit/gameplay.validator.test.js` | Answer, chest, and session-patch validation | Validator chain via request validation helper | Exact allowed fields; nullable choice; chest indexes 0–2; only permitted patch forms |
| `tests/unit/points-for.test.js` | `pointsFor` boundary scoring | None | Correct at 0, 10,000, and 20,000 ms → 1; incorrect or 20,001 ms → 0 |
| `tests/unit/question.transaction.test.js` | Transactional question create | Models, question-set service, question repository | Parent lock, next position, question and choices all created in one transaction |
| `tests/unit/question.validator.test.js` | Question create/update validation | Validator helper | Exactly one correct choice accepted; two rejected; update may omit choices |
| `tests/unit/results-ranking.test.js` | Results ranking | None | Score/correct-answer/time ordering; tied players share competition rank |
| `tests/unit/session.gameplay.test.js` | Session start and question progression | Models and session/player/question-set repositories | Start initializes timers/player question; only next position allowed and end distinguished |
| `tests/unit/upload-cover.test.js` | Cover-upload validation | Multipart test helper | PNG accepted despite generic MIME; over 1 MB returns 413; non-image rejected |

One mock example:

```javascript
jest.mock('../../src/repositories/user.repository', () => ({
  findForLogin: jest.fn(),
}));
```

The authentication service test supplies controlled repository/password results and asserts that a missing school ID and a wrong password produce the same public error. It tests service logic without a database because persistence and cryptography are replaced with mocks; it guards against leaking whether an account exists.

## 6 · HTTP tests with Supertest (tool 4)

| File | Module | Success cases | Failure cases covered |
|---|---|---|---|
| `tests/api/auth.api.test.js` | Register, login, `/auth/me` | Registration, signed-in identity | Invalid data 400; duplicate school ID 409; unknown/wrong credentials 401; protected route 401 |
| `tests/api/users.api.test.js` | Account administration | Admin list without hashes; role change | Non-admin denied; invalid role/user; admin cannot change own role |
| `tests/api/question-sets.api.test.js` | Question sets | Host create/read | Invalid/unauthorized, non-owner access, unknown set 404, set in use cannot be changed |
| `tests/api/questions.api.test.js` | Nested questions | Create a question with one correct choice | Multiple correct choices 400; auth/ownership/set existence; set in use is frozen |
| `tests/api/sessions.api.test.js` | Sessions and joining | Create session, join/rejoin, serve question, answer | Invalid body 400, unauthenticated 401, forbidden 403, missing resource 404, no questions 409, outsider denied |
| `tests/api/results.api.test.js` | Hub results | Valid key returns finished games | Missing/invalid key and invalid `since` filter |
| `tests/api/example.hub.api.test.js` | Health, routing, CORS, Hub access | Health 200 and allowed origin | Unknown route 404; results without key; unlisted origin receives no CORS permission |
| `tests/api/docs.api.test.js` | OpenAPI and Swagger UI | OpenAPI JSON and docs UI | Validates documented operations include summaries, responses, and a 2xx response |

The test database is separate so tests can wipe, migrate, and reseed deterministic data without deleting or modifying the developer database. That isolation also makes repeated runs predictable and lets CI create its own clean database.

Jest result: **19 suites passed, 65 tests passed, 0 failed**. Capture screenshot S6.1 from your own terminal after running `npm test`.

## 7 · Coverage (tool 5)

`npm run test:coverage` result:

| Statements | Branches | Functions | Lines |
|---:|---:|---:|---:|
| **78.53%** (860/1095) | **60.03%** (311/518) | **76.66%** (161/210) | **80.49%** (817/1015) |

Two lowest individual files by line coverage in the generated report:

| File | Line coverage | Lines not executed | Assessment |
|---|---:|---|---|
| `src/utils/paginate.js` | 33.33% (1/3) | `toOffset` and `envelope` bodies (source lines 4–9); default-parameter branches also untested | Deserves focused unit tests: test explicit page/limit, defaults, offsets, and envelope page-count behavior. These helpers serve list endpoints. |
| `src/services/question.service.js` | 45.83% (11/24) | `get` (lines 21–24), most of `update` (30–33), and `remove` (39–42) | Deserves tests: nested question read/update/delete paths and not-found/authorization outcomes are meaningful behavior not otherwise fully covered. |

`src/controllers/question-set.controller.js` is another low-coverage file (50% lines); list, include mapping, update response, delete, and cover-upload controller paths are unexercised by the Jest tests. Coverage counts execution, not correctness. Screenshot S7.1 should show the fresh coverage summary or HTML report.

## 8 · Documentation against reality: Swagger UI (tool 6)

The API serves OpenAPI from `src/docs/openapi.yaml` and Swagger UI under `/api/v1/docs/`. Automated tests check the OpenAPI document, operation summaries/responses, and that the UI route serves. No interactive browser “Try it out” comparison was performed for this report.

| Operation | Documented response expectation | Actual response | Matches? | Fix made |
|---|---|---|---|---|
| `GET /health` | 200 when database is available | Automated HTTP test: 200 | Yes in automated test | None |
| `POST /sessions` (valid host and owned set) | 201 with six-digit code | Supertest: 201 and matching response shape | Yes in automated test | None |
| `GET /results` without Hub key | 401 structured authorization error | Automated test checks Hub-key requirement | Yes in automated test | None |

For rubric completion, open local `/api/v1/docs/`, authorize using a local token, try one public operation, one authorized success, and one expected failure. Record the observed bodies and add screenshots S8.1–S8.2; those manual observations are currently pending.

## 9 · Security from outside: browser and curl (tool 7)

No separate browser or curl commands were run for this report. The following items are automated/code evidence, not a substitute for the requested terminal screenshots.

| ID | Check | Command/action for manual verification | Expected | Actual |
|---|---|---|---|---|
| SEC-01 | `/results` without key | `curl -i http://localhost:3001/api/v1/results` | 401 `HUB_KEY_REQUIRED` | Automated tests/collection exercise missing-key rejection; manual curl not run |
| SEC-02 | `/results` with key | `curl -i -H "X-Hub-Key: <local key>" http://localhost:3001/api/v1/results` | 200 contract response | Automated tests exercise valid key; manual curl not run |
| SEC-03 | CORS allowed origin | `curl -i -H "Origin: http://localhost:5173" http://localhost:3001/api/v1/health` | `access-control-allow-origin` present for configured origin | Supertest tests configured allowed origin; manual curl not run |
| SEC-04 | CORS unlisted origin | `curl -i -H "Origin: http://evil.test" http://localhost:3001/api/v1/health` | No CORS permission for that origin | Supertest tests unlisted origin; manual curl not run |
| SEC-05 | Broken JSON | Send malformed JSON to a JSON endpoint | 400 JSON error; no stack trace | Not separately verified in this report |
| SEC-06 | Changed token | Alter one character in a valid token and request `/auth/me` | 401 | Newman collection contains changed-token case and the complete collection passed; no separate curl capture |

Capture screenshots S9.1–S9.2 for SEC-03 and SEC-04 from your terminal.

## 10 · Clean machine and live API: GitHub Actions and Render (tool 8)

### 10.1 GitHub Actions

`.github/workflows/check.yml` configures a GitHub Actions job using Ubuntu, PostgreSQL 16, Node 22, `npm ci`, database creation, and `node scripts/ci-check.js`. The latest run on `main`, run timestamp, scorecard A–O, and release-to-commit relationship were not checked. Add screenshot S10.1 from the actual Actions Summary page.

### 10.2 Live smoke test

The README lists the Render API at `https://reach-for-the-stars-api-k4pj.onrender.com/api/v1`; no live request was made for this report. Fill actual results after running the Render environment. Do not put live passwords or Hub keys in the report.

| # | Live step | Expected | Actual |
|---:|---|---|---|
| 1 | `GET /health` after the service has slept | 200, database up; record cold-start duration | Not run |
| 2 | `GET /game-info` | Correct game, developer, and version | Not run |
| 3 | Admin logs in and promotes a host | Both requests succeed | Not run |
| 4 | Host creates a set/game; two players join | 201 responses | Not run |
| 5 | Play to completion and close game | Points awarded; close succeeds | Not run |
| 6 | `GET /results` with live Hub key | Finished game and ranks | Not run |

Add screenshot S10.2 of the live `/results` response with any secret values redacted.

## 11 · Defects found and conclusion

### 11.1 Defect log

| # | Found by | What went wrong | Cause | Fix | Commit |
|---|---|---|---|---|---|
| D-01 | Initial Newman run; Module 1 non-owner test | “Not the Owner” edit returned 200 instead of 403 | The collection logged in the same seeded host account for both the owner and “other host” | Changed the collection's host login to `2099-0001`, retaining `2099-0002` for the different host | Not captured |
| D-02 | Initial Newman run; Module 2 session creation | Session creation returned 403; later requests used an unset session code and failed | The host token did not own seeded question set 1 | Corrected the host identity so it owns/uses the seeded set; subsequent session requests received a real code | Not captured |
| D-03 | Initial Newman run / repeat-run analysis; Accounts | Role update targeted an undefined account ID when registration returned 409 on an existing account | The registration script only saved the ID on 201 | The admin-list test now finds school ID `2099-9999`, asserts it exists, and refreshes the collection variable | Not captured |

The initial collection run had 18 failed assertions. After these collection fixes, a repeat run completed 117 requests with **172 assertions and 0 failures**. These were collection/test-data defects; the evidence does not establish that the API had a corresponding runtime defect.

### 11.2 Results summary

| Tool | Cases | Passed | Failed | Known issue / gap |
|---|---:|---:|---:|---|
| Postman manual | 0 recorded | — | — | Manual cases and evidence screenshots still required |
| Collection / Newman | 117 requests; 172 assertions | 172 assertions | 0 | Run was local; no Postman Runner screenshot or per-folder counts captured |
| Jest unit + Supertest | 65 tests; 19 suites | 65 | 0 | Coverage gaps remain, especially pagination and question service read/update/delete |
| Swagger, browser/curl, live | Not run manually | — | — | Manual Swagger, security terminal evidence, GitHub Actions result, and Render smoke tests remain |

### 11.3 Conclusion

The local automated evidence is positive: all 65 Jest tests passed, and the Week 12 Newman collection passed all 172 assertions after its test data and repeat-run handling were corrected. The API is not fully proven ready for SE2 by this report because manual Postman trials, interactive Swagger checks, live deployment checks, and the latest CI scorecard have not been captured. The most important free-plan risk is cold starts or service/database availability after inactivity; the live health and full-game path still need to be exercised. The first additional automated tests I would add are unit tests for pagination helpers and service/API coverage for nested question get, update, and delete. The screenshots and actual live results must come from the student's own build and screen.

**Confirmation:** Complete only after checking every result and adding your own evidence.  
**Name and date:** Chrisjay M. Bibat / ____________________
