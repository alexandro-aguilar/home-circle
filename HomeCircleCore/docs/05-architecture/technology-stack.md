# Technology stack

## Status

Proposed

## Context

Selection of the backend technology stack.

## Decision

- TypeScript
- AWS Lambda
- API Gateway HTTP API
- AWS Cognito
- PostgreSQL 18
- Amazon SQS
- CloudWatch
- Terraform
- LocalStack

## Consequences

- TypeScript keeps the backend implementation consistent with the rest of the JavaScript ecosystem.
- The platform is operationally aligned to AWS services from day one.
- PostgreSQL gives us transactional modeling for tenancy, memberships, and billing-ready records.
- Terraform becomes the source of truth for infrastructure instead of CDK.
