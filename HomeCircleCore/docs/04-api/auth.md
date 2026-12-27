# Auth

## Topics To Specify

- identity provider and token format
- tenant resolution strategy
- role and permission claims
- service-to-service authentication
- session or token revocation behavior

## Backend Requirements

- all protected routes validate identity and tenant context
- authorization decisions are auditable for sensitive actions
- machine credentials are isolated from end-user credentials
