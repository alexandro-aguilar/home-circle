# Software Architecture

## Status

Proposed

## Context

We need a repeatable architecture for a serverless HTTP API: domain-focused Lambda functions, modular infrastructure, and shared cross-cutting utilities. The goal is to let new projects clone this layout, plug in new domains, and deploy consistently to LocalStack or AWS.

## Decision

Adopt a monorepo with a modular Lambda layout and a matching Terraform stack. Key structure:

- Application code lives under `app/`, compiled to `app/.bin` via `esbuild.ts`.
- Shared cross-cutting code sits in `app/src/core` (config, middleware, logging, metrics, tracing, JWT, environment helpers).
- Domain features are isolated per module in `app/src/modules/*` (abilities, backgrounds, characters, etc.), keeping domain code decoupled while reusing core utilities.
- Infrastructure sits in `terraform/`, with reusable modules for Lambda and API Gateway plus environment-specific `tfvars` files under `terraform/environments/`.
- Developer tooling (linting, build, scripts) lives at the repo root alongside `package.json`, `eslint.config.mjs`, and helper scripts in `scripts/`.

Annotated folder snapshot for reuse:

```
app/
  src/
    core/              # shared config, middleware, observability utilities
    modules/           # one folder per domain (abilities, backgrounds, characters, ...)
      <domain>/
        application/   # use-cases or services (when present)
        config/        # module-level settings and DI wiring
        domain/        # entities, value objects, exceptions
        infrastructure/# adapters: db, messaging, external APIs
        interface/     # handlers, DTOs, HTTP contracts
  .bin/                # esbuild outputs consumed by Terraform

terraform/
  main.tf              # orchestrates providers, modules, and locals
  modules/
    lambda/            # reusable Lambda factory
    apigateway/        # reusable HTTP API + integrations
  environments/
    local/ dev/ prod/  # tfvars and backend settings per environment

scripts/               # helper scripts for Cognito users, etc.
esbuild.ts             # build pipeline entrypoint
package.json           # npm/yarn scripts (build, deploy, lint, etc.)
```

## Options Considered

- Monolithic containerized API (ECS/EKS) with a single codebase and shared runtime.
- Multiple repos per bounded context (one Lambda module per repo) with separate infrastructure stacks.
- Serverless monorepo with shared core utilities and modular Terraform (chosen).

## Consequences

- Positive outcome: Fast local dev via LocalStack; consistent build/deploy across environments; easy module reuse when cloning to new projects.
- Positive outcome: Clear boundaries between shared core and domain-specific code, simplifying onboarding and refactors.
- Negative tradeoff: More upfront wiring (esbuild outputs consumed by Terraform) and discipline needed to keep core contracts stable across modules.
- Negative tradeoff: Monorepo coupling can slow CI if every module rebuilds; requires caching or targeted builds.
- Follow-up work: Document per-module conventions (naming, DTO patterns); add CI for `yarn build`, `yarn lint`, and `terraform -chdir=terraform validate`; generate terraform-docs for modules.
