# HomeCircle Backend Docs

This folder is the source of truth for backend product intent, domain rules, API behavior, and architecture decisions.

## Writing Order

Start in this order:

1. `00-product/vision.md`
2. `01-domain/core-entities.md`
3. `02-requirements/non-functional.md`
4. `03-specs/*/spec.md`
5. `04-api/*`
6. `05-architecture/*`
7. `06-decisions/*`

## Documentation Rules

- `03-specs/` defines what the backend must do.
- `04-api/` defines how clients and integrations interact with it.
- `05-architecture/` explains how the system is built to satisfy the specs.
- `06-decisions/` captures durable technical choices and tradeoffs.
- `07-delivery/` tracks what ships first and how quality is verified.

## Backend Scope

This repo covers backend concerns only:

- multi-tenant application behavior
- APIs and auth
- background jobs and events
- persistence and integrations
- observability, security, and delivery

Frontend UX, visual design, and client-side interaction details should live outside this folder unless they directly affect API contracts.
