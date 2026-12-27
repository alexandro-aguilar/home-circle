# Events And Jobs

## Event Candidates

- tenant onboarded
- resident invited
- invoice generated
- payment recorded
- maintenance request created
- visit authorized
- notification requested

## Job Candidates

- recurring billing run
- payment reconciliation
- notification delivery retry
- integration sync
- data export

## Design Constraints

- every job must preserve tenant context
- retries must be safe
- failures must be observable and recoverable
