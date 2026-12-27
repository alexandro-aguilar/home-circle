# Core Entities

## Entity List

- `Tenant`
- `Property`
- `Unit`
- `Resident`
- `Household`
- `StaffUser`
- `Vendor`
- `Charge`
- `Invoice`
- `Payment`
- `LedgerEntry`
- `MaintenanceRequest`
- `WorkOrder`
- `Visit`
- `Notification`
- `Document`

## Modeling Notes

Capture for each entity:

- unique identifiers
- ownership boundaries
- lifecycle states
- key invariants
- relationships to other entities
- audit requirements

## Initial Invariants

- every business record belongs to exactly one tenant
- units belong to one property at a time
- residents can be linked to multiple units through explicit membership records
- financial postings must be traceable and append-only
- maintenance and access events must be timestamped and attributable
