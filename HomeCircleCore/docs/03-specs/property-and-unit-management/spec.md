# Property And Unit Management Spec

## Problem

Administrators need an accurate model of buildings, towers, blocks, units, and occupancy relationships to support the rest of the platform.

## Actors

- tenant admin
- resident

## Scope

- create and update property hierarchy
- register units and metadata
- attach residents or households to units
- track occupancy and ownership status

## Key Rules

- a unit must belong to one property structure
- occupancy history should remain auditable
- inactive units must not appear as available for new assignments without explicit reactivation

## Acceptance Criteria

- admins can create and update property structures
- units support status and occupancy changes
- resident-to-unit relationships are queryable and time-bounded
