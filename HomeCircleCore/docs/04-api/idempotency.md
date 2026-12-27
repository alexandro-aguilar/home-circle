# Idempotency

## Where Required

- tenant onboarding
- payment recording
- webhook processing
- notification dispatch requests
- any create operation triggered by unreliable clients or external callbacks

## Design Questions

- header-based idempotency keys vs domain-derived keys
- retention window for idempotency records
- whether response replay returns original payload or normalized state
