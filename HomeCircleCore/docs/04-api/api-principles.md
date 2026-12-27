# API Principles

## Direction

Define consistent API behavior before implementation for both internal services and external clients.

## Principles

- tenant context must be explicit or derivable without ambiguity
- writes should support idempotency where duplication is costly
- error payloads should be machine-readable
- pagination, filtering, and sorting should be predictable
- audit-sensitive actions should expose stable identifiers for traceability

## Questions To Resolve

- REST only vs REST plus async event contracts
- public API versioning strategy
- whether admin and resident APIs are separated by route space or only by authorization
