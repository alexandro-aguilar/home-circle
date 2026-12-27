# Error Model

## Goals

- clients can distinguish validation, authorization, conflict, and dependency failures
- errors contain stable codes, not only free text
- internal details are not leaked to untrusted callers

## Minimum Error Shape

- `code`
- `message`
- `details`
- `requestId`
- `timestamp`

## Common Cases

- validation failure
- unauthorized
- forbidden
- not found
- conflict
- idempotency replay
- dependency unavailable
