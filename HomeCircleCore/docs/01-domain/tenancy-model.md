# Tenancy Model

## Current Direction

The system is backend-first and multi-tenant from the start.

## Decisions To Nail Down

- shared database with tenant partitioning vs isolated databases
- tenant-scoped identifiers vs global identifiers
- per-tenant configuration storage
- encryption boundaries for sensitive records

## Required Guarantees

- no cross-tenant reads or writes
- all async jobs preserve tenant context
- audit logs can be filtered by tenant
- rate limits and quotas can be applied per tenant
