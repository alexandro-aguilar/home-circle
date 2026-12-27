# Resident And Account Management Spec

## Problem

Residents, staff, and vendors need secure accounts tied to the correct tenant and role set.

## Actors

- tenant admin
- resident
- vendor

## Scope

- invite user
- activate account
- assign roles
- link users to domain entities such as units or work orders

## Key Rules

- identity and domain membership should be separable
- users may have multiple roles within a tenant
- cross-tenant account access must be explicit and rare

## Acceptance Criteria

- users can be invited and activated
- roles and memberships are enforced consistently
- deactivation preserves audit history
