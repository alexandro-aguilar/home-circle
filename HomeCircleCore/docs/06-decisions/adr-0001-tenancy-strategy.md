# ADR-0001: Tenancy Strategy

## Status

Proposed

## Context

HomeCircle is intended to serve multiple condominium or cluster tenants from one backend platform. Tenant isolation affects data modeling, auth, observability, and operations.

## Decision

Pending.

## Options Considered

- shared database, tenant-scoped rows
- shared infrastructure, isolated databases per tenant
- hybrid approach by tenant tier

## Consequences

Document tradeoffs in:

- isolation strength
- operational complexity
- cost
- migration flexibility
