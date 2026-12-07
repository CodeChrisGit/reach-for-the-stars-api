# Reach for the Stars - System Diagrams

This folder contains the final UML and system diagrams for the implemented Reach for the Stars REST API. The diagrams follow the current routes, Sequelize models, PostgreSQL migrations, authentication rules, and gameplay services.

## Diagram index

| Diagram | File | What it shows |
|---|---|---|
| Use case | [use-case.png](use-case.png) | Players, hosts, administrators, and the Library Game Hub interacting with the REST API. |
| Class | [class.png](class.png) | UML domain classes, attributes, operations, and relationships for the game model and gameplay services. |
| Sequence | [sequence.png](sequence.png) | Transaction flow for an authenticated player submitting an answer. |
| Activity | [activity.png](activity.png) | Gameplay flow for session checks, timed answers, scoring, streak rewards, Mystery Chests, and completion. |
| ERD | [erd.png](erd.png) | PostgreSQL tables, primary and foreign keys, unique constraints, and entity relationships. |
| Architecture | [architecture.png](architecture.png) | Express API layers, PostgreSQL, cover uploads, public routes, protected routes, and Render deployment. |

## Implemented structure

- Public routes include `/health`, `/game-info`, `/openapi.json`, and `/docs`.
- Protected routes use JWT authentication and role-based middleware for hosts, players, and administrators.
- Gameplay is performed transactionally and uses server-side timers, answer records, player state, and Mystery Chest rewards.
- The database is implemented with Sequelize migrations and PostgreSQL.
- The diagrams reflect the final build, not the original group design alone.
