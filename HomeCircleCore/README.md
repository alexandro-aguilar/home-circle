# HomeCircle Backend

HomeCircle is a backend-first SaaS platform for condominium and cluster management. This repository contains the modular Lambda application under `app/`, shared core utilities under `app/src/core`, and Terraform infrastructure under `terraform/`.

## Stack

- TypeScript
- AWS Lambda
- API Gateway HTTP API
- Cognito User Pool with `email + password`
- PostgreSQL 18
- SQS
- CloudWatch
- Terraform
- LocalStack for local AWS emulation

## Current Scope

The implemented foundation covers:

- tenant creation
- tenant admin invitations
- tenant-scoped auth context resolution
- property creation, listing, and updates
- unit creation, listing, and updates
- resident invitations
- resident-to-unit memberships
- audit events
- idempotent create flows

## Prerequisites

- Node.js `24`
- Yarn `4`
- Docker
- Terraform `>= 1.6`

## Environment

Start from the template:

```bash
cp .env.template .env
```

Important variables:

- `DATABASE_URL`
- `COGNITO_USER_POOL_ID`
- `COGNITO_USER_POOL_CLIENT_ID`
- `COGNITO_AWS_REGION`
- `AUTH_MODE`
- `ALLOW_INSECURE_LOCAL_TOKENS`
- `IDEMPOTENCY_TTL_HOURS`

For local-only development, `ALLOW_INSECURE_LOCAL_TOKENS=true` allows `dev:` bearer tokens so handlers can be exercised before Cognito is provisioned.

## Local Development

1. Install dependencies

```bash
yarn install
```

2. Start PostgreSQL 18 and LocalStack

```bash
yarn local:up
```

3. Build the Lambda handlers

```bash
yarn build
```

4. Run tests and lint

```bash
yarn test --runInBand
yarn lint
```

The PostgreSQL schema is initialized from `terraform/sql/init/001_init.sql` the first time the local volume is created.

## Infrastructure

Terraform is the source of truth under `terraform/`.

Typical workflow:

```bash
yarn build
terraform -chdir=terraform init
terraform -chdir=terraform apply \
  -var="database_url=$DATABASE_URL" \
  -var="environment=dev"
```

## Handler Layout

The repo currently uses one exported Lambda handler per file:

- `app/src/modules/tenant/interface/handlers/createTenantHandler.ts`
- `app/src/modules/property/interface/handlers/createPropertyHandler.ts`

Each handler owns one endpoint and delegates to domain services plus `app/src/core`.

## Main Scripts

- `yarn build`
- `yarn build:local`
- `yarn test`
- `yarn lint`
- `yarn local:up`
- `yarn local:down`
- `yarn infra:fmt`
- `yarn infra:validate`
