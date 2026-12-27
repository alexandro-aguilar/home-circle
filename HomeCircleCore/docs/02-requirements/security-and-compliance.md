# Security And Compliance

## Security Requirements

- authenticate all callers using a supported identity provider
- authorize actions using tenant-aware roles and policies
- log privileged operations and sensitive data access
- protect uploaded documents with scoped access control
- prevent duplicate or replayed financial requests

## Compliance Questions

- what regional data protection obligations apply
- which payment data will be stored vs delegated to a payment provider
- retention periods for audit and security events

## Abuse Cases To Cover

- resident accessing another tenant's unit or invoice
- repeated webhook delivery creating duplicate ledger entries
- vendor account attempting broader property enumeration
- staff exporting sensitive data without authorization
