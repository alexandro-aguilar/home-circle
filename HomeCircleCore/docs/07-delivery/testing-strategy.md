# Testing Strategy

## Layers

- unit tests for domain rules and policies
- integration tests for data access and third-party adapters
- contract tests for APIs and provider callbacks
- end-to-end tests for critical tenant workflows

## Priority Flows

- tenant onboarding
- resident invitation and activation
- invoice generation and payment recording
- maintenance request lifecycle
- visitor authorization validation

## Release Gates

- schema and infrastructure changes reviewed
- critical API contracts validated
- observability added for new workflows
