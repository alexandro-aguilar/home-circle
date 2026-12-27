# Notifications Spec

## Problem

The backend must notify users about billing, maintenance, access, and account events without coupling delivery logic into each module.

## Actors

- system
- tenant admin
- resident

## Scope

- trigger domain notifications
- route by channel and preference
- track delivery attempts and outcomes

## Key Rules

- business events should publish intent, not channel-specific logic
- retry behavior must avoid duplicate user-visible side effects where possible
- notification preferences must remain tenant-aware

## Acceptance Criteria

- domain modules can emit notification requests
- delivery attempts are traceable
- channel failures can retry or dead-letter safely
