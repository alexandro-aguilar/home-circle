# Billing And Ledger Spec

## Problem

The backend must support recurring dues, ad hoc charges, payments, and financial auditability.

## Actors

- finance manager
- resident
- platform admin

## Scope

- create charge definitions
- generate invoices or statements
- record payments
- post adjustments and refunds
- maintain immutable ledger entries

## Key Rules

- financial side effects must be idempotent
- ledger records should be append-only
- invoice totals must be reproducible from underlying entries

## Open Questions

- whether payment collection is in-app or external only
- whether late fees are rule-based or manually approved

## Acceptance Criteria

- recurring and one-time charges can be created
- payments can be recorded and reconciled
- balances can be calculated per resident and unit
- every financial mutation produces an audit trail
