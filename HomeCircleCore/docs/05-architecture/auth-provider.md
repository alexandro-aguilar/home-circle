# Auth Provider

## Status

Proposed

## Context

Application needs authentication and authorization

## Decision

Auth provider is AWS Cognito with `email + password` only for v1.

## Notes

- users are invited by platform or tenant admins
- Cognito handles sign-in, password reset, and email verification
- the backend resolves tenant access from HomeCircle database roles after JWT validation
- no Google, Facebook, Apple, SAML, or OIDC federation in v1
