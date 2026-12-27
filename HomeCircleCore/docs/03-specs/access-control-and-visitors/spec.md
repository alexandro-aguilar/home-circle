# Access Control And Visitors Spec

## Problem

Tenants need a backend workflow for guest authorization and access event traceability.

## Actors

- resident
- security operator
- tenant admin

## Scope

- create visitor authorization
- validate visit windows
- record entry and exit events
- revoke or expire access

## Key Rules

- visits must have explicit validity windows
- revoked or expired visits must not be accepted
- security actions require operator attribution

## Acceptance Criteria

- residents can create guest authorizations within policy constraints
- operators can validate and record access events
- expired authorizations are rejected consistently
