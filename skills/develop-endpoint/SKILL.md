---
name: develop-endpoint
description: Implement a new HomeCircle HTTP endpoint or change an existing endpoint's public behavior, including route wiring, Jest unit tests, and the OpenAPI contract.
---

# Develop a HomeCircle endpoint

1. Work from the affected project directory. Find a nearby endpoint in `app/src/modules/` with a similar auth scope and read its handler, HTTP schema, controller, and application code. Read related tests in `test/` and the matching feature spec if available.
2. Follow that endpoint's Middy middleware order, Joi validation, request context, dependency injection and response conventions. Add or update the route in `terraform/main.tf` as needed and match its handler and auth configuration to the implementation.
3. Add Jest unit tests in `test/` for successful behavior and the relevant error paths, such as invalid input or missing authorization, using the existing test style and mocking external dependencies where needed.
4. Add every new method and path to the appropriate OpenAPI contract in `docs/04-api/openapi/`. If the contract does not exist, initialize it there using the layout in that directory's README. For an existing operation, update the contract whenever its public behavior changes. Check the path parameters, security, request schema, response bodies, and status codes against the route and implementation.
5. Run the checks in the root `AGENTS.md` for the files changed. Include the OpenAPI operation and test coverage in the handoff.
