# CLAUDE.md

Follow the [shared development workflow](../AGENTS.md) and [project guidance](AGENTS.md). Run the commands below from this directory.

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

HomeCircle is a backend-first SaaS platform for condominium and cluster management, built as a modular Lambda application. The codebase uses TypeScript, AWS Lambda, PostgreSQL 18, and Terraform for infrastructure.

## Development Commands

### Build & Watch
- `yarn build` - Build all Lambda handlers to `app/.bin/` using esbuild
- `yarn build:local` - Build with watch mode and source maps for local development

### Testing
- `yarn test` - Run all tests with Jest
- `yarn test --runInBand` - Run tests sequentially (required for database tests)
- `yarn test:watch` - Run tests in watch mode
- Tests are located in `test/` directory (separate from source)

### Linting & Formatting
- `yarn lint` - Check code with ESLint
- `yarn lint:fix` - Auto-fix linting issues
- `yarn format` - Format code with Prettier

### Local Environment
- `yarn local:up` - Start PostgreSQL 18 and LocalStack with Docker Compose
- `yarn local:down` - Stop and remove local services with volumes
- Database schema is initialized from `terraform/sql/init/001_init.sql` on first run

### Infrastructure
- `yarn infra:fmt` - Format Terraform files
- `yarn infra:validate` - Validate Terraform configuration
- Terraform deployment:
  ```bash
  yarn build
  terraform -chdir=terraform init
  terraform -chdir=terraform apply -var="database_url=$DATABASE_URL" -var="environment=dev"
  ```

## Architecture

### Module Structure

The codebase follows a modular, domain-driven architecture. Each module under `app/src/modules/` is organized by vertical slice:

```
app/src/modules/<module-name>/
  ├── domain/           # Entities, DTOs, value objects
  ├── application/      # Commands, command handlers, orchestration
  ├── infrastructure/   # Services, repositories, external integrations
  ├── interface/        # HTTP layer
  │   ├── handlers/     # Lambda handler entry points (auto-discovered by esbuild)
  │   ├── controllers/  # Request/response orchestration
  │   └── http/         # Request schemas (Joi validation)
  └── config/           # Dependency injection container setup
```

Current modules: `auth`, `property`, `resident`, `tenant`

### Core Utilities

`app/src/core/` contains shared, cross-cutting concerns:
- `auth/` - Authentication and authorization
- `audit/` - Audit event tracking
- `domain/` - Base domain types and exceptions
- `idempotency/` - Idempotent request handling
- `identity/` - User identity resolution
- `infrastructure/` - Database schema (Drizzle ORM)
- `middleware/` - Middy middleware (request validation, response handling, error handling)
- `persistence/` - Database abstraction layer
- `users/` - User and access management
- `utils/` - Logger, Metrics, Tracer (AWS Lambda Powertools)

### Lambda Handler Pattern

Each Lambda handler follows this pattern:
1. Lives in `app/src/modules/<module>/interface/handlers/<name>Handler.ts`
2. Exports a `handler` function wrapped with Middy middleware
3. Resolves request context (authentication, tenant scope, roles)
4. Delegates to a Controller for business logic
5. Controllers call Command Handlers for state changes
6. Command Handlers coordinate domain services and repositories

Example middleware chain:
- `requestValidator()` - Joi schema validation
- `requestHandler()` - Metrics and tracing setup
- `logMetrics()` - CloudWatch metrics
- `captureLambdaHandler()` - X-Ray tracing
- `responseHandler()` - Standardized error/success responses

### Dependency Injection

The codebase uses Inversify for DI:
- Each module has `config/container.ts` with its bindings
- Shared runtime services (Logger, Metrics, Tracer, TenantService) are provided by `core/application/runtimeServices.ts`
- Controllers and Command Handlers are resolved from the container in handlers

### Database

- Uses Drizzle ORM with PostgreSQL
- Schema defined in `app/src/core/infrastructure/database/schema.ts`
- Database interface in `app/src/core/persistence/database.ts` provides:
  - `drizzle` - Drizzle ORM instance
  - `query()` - Raw SQL queries
  - `withTransaction()` - Transaction support
- Migrations applied via Terraform SQL scripts in `terraform/sql/init/`

### Build System

The build process (`esbuild.ts`):
1. Auto-discovers all files matching `app/src/**/interface/handlers/*Handler.ts`
2. Bundles each handler as a separate Lambda entry point
3. Outputs to `app/.bin/` preserving directory structure
4. Excludes `@aws-sdk` from bundle (provided by Lambda runtime)
5. Targets Node.js 24

### Authentication

- Uses AWS Cognito User Pool with email + password
- Request context resolution in `core/http/requestContext.ts`
- Supports three modes:
  - `platform` - Platform admin access (for tenant creation)
  - `tenant` - Tenant-scoped access (most endpoints)
  - `public` - No authentication required
- Local development: Set `ALLOW_INSECURE_LOCAL_TOKENS=true` and use `dev:` bearer tokens

### Idempotency

Idempotent operations use `Idempotency-Key` header:
- Implemented in `core/idempotency/`
- TTL configured via `IDEMPOTENCY_TTL_HOURS` env var
- Prevents duplicate creates for tenant, property, unit, etc.

## Important Patterns

### Error Handling
- Domain exceptions extend `Exception` from `core/domain/exceptions/Exception.ts`
- HTTP middleware automatically maps exceptions to appropriate status codes
- Use specific exception types (e.g., `NotFoundError`, `ValidationError`) not generic `Error`

### Request Validation
- All request schemas defined using Joi in `<module>/interface/http/schemas.ts`
- Validated via `requestValidator()` middleware before reaching controller
- Returns 400 with validation details on failure

### Tenant Scoping
- Most operations are tenant-scoped via request context
- Request context includes: `actorId`, `tenantId`, `roles`, `organizationId`
- Resolved in each handler based on authentication and endpoint requirements

## Environment Setup

Required environment variables (see `.env.template`):
- `DATABASE_URL` - PostgreSQL connection string
- `COGNITO_USER_POOL_ID` - Cognito user pool
- `COGNITO_USER_POOL_CLIENT_ID` - Cognito app client
- `COGNITO_AWS_REGION` - AWS region for Cognito
- `AUTH_MODE` - `cognito` or `mock`
- `ALLOW_INSECURE_LOCAL_TOKENS` - `true` for local development
- `IDEMPOTENCY_TTL_HOURS` - Idempotency key TTL (default 24)

## Tech Stack Reference

- Runtime: Node.js 24
- Package manager: Yarn 4
- Language: TypeScript 6
- Framework: AWS Lambda + API Gateway HTTP API
- ORM: Drizzle
- Middleware: Middy
- DI: Inversify
- Validation: Joi
- Testing: Jest with ts-jest
- Build: esbuild
- Infrastructure: Terraform
- Database: PostgreSQL 18
- Local AWS: LocalStack

## graphify

**This project uses graphify for persistent knowledge graph maintenance.** The graph lives in `graphify-out/graph.json` and provides cross-file relationship context that survives across sessions.

### Always-On Behavior

**Before answering architecture or codebase questions, you MUST:**
1. Check if `graphify-out/graph.json` exists using the Read tool
2. If it exists: use `/graphify query "<question>"` to get relationship context from the graph before answering
3. If it doesn't exist: inform the user and offer to build it with `/graphify .`

**After making code changes, you MUST:**
1. Check if `graphify-out/.needs_update` exists
2. If it exists OR you modified TypeScript files: suggest running `/graphify . --update` to refresh the graph
3. Code-only changes are fast (~10s) - no LLM needed, just AST re-extraction

### Questions that REQUIRE graph context

When the user asks these types of questions, query the graph first:
- "How does X connect to Y?" → `/graphify path "X" "Y"`
- "What depends on this module?" → `/graphify query "dependencies of [module]"`
- "Show me the authentication flow" → `/graphify query "authentication flow" --dfs`
- "What are the god nodes?" → Read `graphify-out/GRAPH_REPORT.md` (God Nodes section)
- "What's surprising in this architecture?" → Read `graphify-out/GRAPH_REPORT.md` (Surprising Connections)

### Graph Query Commands

- `/graphify query "question"` - BFS traversal for broad context
- `/graphify query "question" --dfs` - DFS traversal to trace specific paths
- `/graphify path "ConceptA" "ConceptB"` - shortest path between two nodes
- `/graphify explain "NodeName"` - explain a single concept and its connections

### Maintenance Commands

- `/graphify .` - full rebuild (rare - only needed if graph doesn't exist)
- `/graphify . --update` - incremental update (common - after file changes)
- `/graphify . --cluster-only` - re-run clustering without re-extraction

### Graph Outputs

- `graphify-out/graph.json` - machine-readable graph (used by query commands)
- `graphify-out/GRAPH_REPORT.md` - human-readable audit report with god nodes, surprises, questions
- `graphify-out/graph.html` - interactive visualization (open in browser)

### Integration Rules

1. **Read-only**: Never modify `graph.json` directly - use `/graphify` commands to update it
2. **No bash checks**: When running graphify queries, do NOT check if files exist with bash commands (triggers permission prompts). Use Read tool directly or let the command fail gracefully.
3. **Query first, explain second**: Always query the graph before answering architecture questions, then supplement with code reading if needed
4. **Proactive updates**: After editing code, proactively suggest updating the graph
