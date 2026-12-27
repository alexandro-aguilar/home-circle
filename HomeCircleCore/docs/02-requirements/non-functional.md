# Non-Functional Requirements

## Availability

- core read and write APIs should remain available during normal maintenance windows
- background processing failures must be recoverable through retries or replay

## Performance

- define latency SLOs per endpoint class
- define throughput expectations for billing runs and notification fan-out

## Security

- strong tenant isolation
- least-privilege access
- encrypted secrets and protected PII

## Observability

- request tracing across APIs and jobs
- structured logs with tenant context
- metrics for domain-critical workflows

## Operability

- deterministic deployments
- rollback path for infrastructure and schema changes
- documented disaster recovery assumptions
