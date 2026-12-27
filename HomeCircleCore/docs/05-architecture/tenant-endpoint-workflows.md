# API Endpoint Workflows

This document explains how the currently declared API endpoints flow through the codebase.

It reflects the routes defined in `terraform/main.tf` and the current domain-based handler layout under `app/src/modules`.

## Endpoints Covered

### Platform Routes

- `POST /v1/platform/tenants`
- `POST /v1/platform/tenants/{tenantId}/admins/invitations`

### Admin Routes

- `GET /v1/admin/me`
- `POST /v1/admin/properties`
- `GET /v1/admin/properties`
- `PATCH /v1/admin/properties/{propertyId}`
- `POST /v1/admin/units`
- `GET /v1/admin/units`
- `PATCH /v1/admin/units/{unitId}`
- `POST /v1/admin/residents/invitations`
- `POST /v1/admin/memberships`
- `PATCH /v1/admin/memberships/{membershipId}`

## Shared Request Lifecycle

All current handlers follow the same general pattern:

1. API Gateway invokes the Lambda handler.
2. The handler creates request-scoped logging context using the Lambda `awsRequestId`.
3. The handler resolves authenticated `RequestContext` from the `Authorization` header using `resolveRequestContext(...)`.
4. `requestValidator` validates request body, path parameters, or query parameters when a schema is configured.
5. `requestHandler` parses JSON request bodies.
6. The handler extracts the relevant inputs and calls a controller.
7. The controller logs intent and delegates to the corresponding service or command handler.
8. The service performs validation, idempotency checks, persistence, identity-provider work, and audit logging.
9. The handler returns an HTTP status with an object body, or `204` for no-content updates.
10. `responseHandler` serializes object responses into the final API response format.

## Endpoint Journey Diagram

The diagram below shows the typical business flow between endpoints. It is intentionally API-focused, not internal-code-focused.

```mermaid
flowchart TD
    A["POST /v1/platform/tenants"] --> B["POST /v1/platform/tenants/{tenantId}/admins/invitations"]
    B --> C["GET /v1/admin/me"]
    C --> D["POST /v1/admin/properties"]
    D --> E["GET /v1/admin/properties"]
    E --> F["POST /v1/admin/units"]
    F --> G["GET /v1/admin/units"]
    G --> H["POST /v1/admin/residents/invitations"]
    H --> I["POST /v1/admin/memberships"]

    D --> J["PATCH /v1/admin/properties/{propertyId}"]
    E --> J
    F --> K["PATCH /v1/admin/units/{unitId}"]
    G --> K
    I --> L["PATCH /v1/admin/memberships/{membershipId}"]
```

Typical interpretation:

- first create the tenant
- then invite a tenant admin for that tenant
- once acting as a tenant admin, fetch the current actor context
- create and review properties
- create and review units
- invite residents
- create memberships that assign residents to units
- patch endpoints are follow-up maintenance endpoints after creation

## Auth And Context Resolution

Request context is resolved in:

- `app/src/core/http/requestContext.ts`
- `app/src/core/auth/requestContextService.ts`

Current behavior:

- platform routes require `platform_admin`
- admin routes require `tenant_admin`
- the actor is derived from the bearer token, not from the request body
- tenant context may come from `x-tenant-id` when the authenticated user belongs to more than one tenant

The resolved `RequestContext` is used for:

- audit `actorId`
- invitation `invitedByUserId`
- tenant scoping
- tracing through `requestId`

## Platform Tenant Workflows

### `POST /v1/platform/tenants`

Handler:

- `app/src/modules/tenant/interface/handlers/createTenantHandler.ts`

Controller and service path:

- `app/src/modules/tenant/interface/controllers/CreateTenantController.ts`
- `app/src/modules/tenant/application/handlers/CreateTenantCommandHandler.ts`
- `app/src/modules/tenant/infrastructure/tenantService.ts`

Validation:

- `app/src/modules/tenant/interface/http/schemas.ts`

Workflow:

1. Validate tenant creation body.
2. Resolve platform admin request context.
3. Read `name`, `slug`, `settings`, and `admin` from the body.
4. Call `CreateTenantController`.
5. Build and execute `CreateTenantCommand`.
6. `TenantService.createTenant(...)` normalizes the slug.
7. Run the operation through `IdempotencyService` with scope `platform:create-tenant`.
8. Invite the initial admin through the identity provider.
9. Open a transaction.
10. Verify the slug is still unique.
11. Insert the tenant.
12. Upsert the admin user.
13. Assign the `tenant_admin` role.
14. Create the invitation record.
15. Write the `tenant.created` audit event.
16. Return `201`.

Main side effects:

- creates tenant record
- creates or updates the invited admin user
- assigns tenant admin role
- creates invitation
- writes audit event
- triggers identity-provider invitation

### `POST /v1/platform/tenants/{tenantId}/admins/invitations`

Handler:

- `app/src/modules/tenant/interface/handlers/inviteTenantAdminHandler.ts`

Controller and service path:

- `app/src/modules/tenant/interface/controllers/InviteTenantAdminController.ts`
- `app/src/modules/tenant/application/handlers/InviteTenantAdminCommandHandler.ts`
- `app/src/modules/tenant/infrastructure/tenantService.ts`

Validation:

- `app/src/modules/tenant/interface/http/schemas.ts`

Workflow:

1. Validate body and `tenantId`.
2. Resolve platform admin request context.
3. Read `email` and `displayName` from the body.
4. Call `InviteTenantAdminController`.
5. Build and execute `InviteTenantAdminCommand`.
6. `TenantService.inviteTenantAdmin(...)` runs under idempotency scope `platform:tenant-admin-invite:{tenantId}`.
7. Verify the tenant exists.
8. Invite the admin through the identity provider.
9. Open a transaction.
10. Upsert the invited user.
11. Assign `tenant_admin` in invited status.
12. Create the invitation.
13. Write the `tenant.admin_invited` audit event.
14. Return `201`.

Main side effects:

- verifies tenant exists
- creates or updates invited admin user
- assigns tenant admin role
- creates invitation
- writes audit event
- triggers identity-provider invitation

## Auth Workflow

### `GET /v1/admin/me`

Handler:

- `app/src/modules/auth/interface/handlers/getCurrentActorHandler.ts`

Controller and service path:

- `app/src/modules/auth/interface/controllers/GetCurrentActorController.ts`
- `app/src/modules/auth/application/currentActorService.ts`

Workflow:

1. Resolve tenant admin request context.
2. Call `GetCurrentActorController`.
3. `CurrentActorService.getCurrentActor(...)` maps `RequestContext` into a response DTO.
4. Return `200`.

Main side effects:

- none beyond auth and logging

## Property Workflows

### `POST /v1/admin/properties`

Handler:

- `app/src/modules/property/interface/handlers/createPropertyHandler.ts`

Controller and service path:

- `app/src/modules/property/interface/controllers/CreatePropertyController.ts`
- `app/src/modules/property/application/propertyService.ts`

Validation:

- `app/src/modules/admin/interface/http/adminSchemas.ts`

Workflow:

1. Validate property body.
2. Resolve tenant admin request context.
3. Read the idempotency key.
4. Call `CreatePropertyController`.
5. `PropertyService.createProperty(...)` normalizes the property code.
6. Run the operation through `IdempotencyService` using scope `tenant:{tenantId}:property:create`.
7. Insert the property record.
8. Write the `property.created` audit event.
9. Return `201`.

Main side effects:

- creates property record
- writes audit event

### `GET /v1/admin/properties`

Handler:

- `app/src/modules/property/interface/handlers/listPropertiesHandler.ts`

Controller and service path:

- `app/src/modules/property/interface/controllers/ListPropertiesController.ts`
- `app/src/modules/property/application/propertyService.ts`

Workflow:

1. Resolve tenant admin request context.
2. Call `ListPropertiesController`.
3. `PropertyService.listProperties(...)` queries all properties for the tenant.
4. Return `200`.

Main side effects:

- none beyond reading tenant-scoped data

### `PATCH /v1/admin/properties/{propertyId}`

Handler:

- `app/src/modules/property/interface/handlers/updatePropertyHandler.ts`

Controller and service path:

- `app/src/modules/property/interface/controllers/UpdatePropertyController.ts`
- `app/src/modules/property/application/propertyService.ts`

Validation:

- `app/src/modules/admin/interface/http/adminSchemas.ts`

Workflow:

1. Validate patch body and `propertyId`.
2. Resolve tenant admin request context.
3. Call `UpdatePropertyController`.
4. `PropertyService.updateProperty(...)` updates mutable fields.
5. If no row is updated, throw not found.
6. Write the `property.updated` audit event.
7. Return `204`.

Main side effects:

- updates property record
- writes audit event

### `POST /v1/admin/units`

Handler:

- `app/src/modules/property/interface/handlers/createUnitHandler.ts`

Controller and service path:

- `app/src/modules/property/interface/controllers/CreateUnitController.ts`
- `app/src/modules/property/application/propertyService.ts`

Validation:

- `app/src/modules/admin/interface/http/adminSchemas.ts`

Workflow:

1. Validate unit creation body.
2. Resolve tenant admin request context.
3. Read the idempotency key.
4. Call `CreateUnitController`.
5. `PropertyService.createUnit(...)` runs under idempotency scope `tenant:{tenantId}:unit:create`.
6. Verify the referenced property belongs to the tenant.
7. Insert the unit record.
8. Write the `unit.created` audit event.
9. Return `201`.

Main side effects:

- verifies property exists
- creates unit record
- writes audit event

### `GET /v1/admin/units`

Handler:

- `app/src/modules/property/interface/handlers/listUnitsHandler.ts`

Controller and service path:

- `app/src/modules/property/interface/controllers/ListUnitsController.ts`
- `app/src/modules/property/application/propertyService.ts`

Validation:

- `app/src/modules/admin/interface/http/adminSchemas.ts`

Workflow:

1. Validate optional `propertyId` query parameter.
2. Resolve tenant admin request context.
3. Call `ListUnitsController`.
4. `PropertyService.listUnits(...)` lists all tenant units, optionally filtered by property.
5. Return `200`.

Main side effects:

- none beyond reading tenant-scoped data

### `PATCH /v1/admin/units/{unitId}`

Handler:

- `app/src/modules/property/interface/handlers/updateUnitHandler.ts`

Controller and service path:

- `app/src/modules/property/interface/controllers/UpdateUnitController.ts`
- `app/src/modules/property/application/propertyService.ts`

Validation:

- `app/src/modules/admin/interface/http/adminSchemas.ts`

Workflow:

1. Validate patch body and `unitId`.
2. Resolve tenant admin request context.
3. Call `UpdateUnitController`.
4. `PropertyService.updateUnit(...)` updates mutable unit fields.
5. If no row is updated, throw not found.
6. Write the `unit.updated` audit event.
7. Return `204`.

Main side effects:

- updates unit record
- writes audit event

## Resident And Membership Workflows

### `POST /v1/admin/residents/invitations`

Handler:

- `app/src/modules/resident/interface/handlers/inviteResidentHandler.ts`

Controller and service path:

- `app/src/modules/resident/interface/controllers/InviteResidentController.ts`
- `app/src/modules/resident/application/residentService.ts`

Validation:

- `app/src/modules/admin/interface/http/adminSchemas.ts`

Workflow:

1. Validate resident invitation body.
2. Resolve tenant admin request context.
3. Read the idempotency key.
4. Call `InviteResidentController`.
5. `ResidentService.inviteResident(...)` runs under idempotency scope `tenant:{tenantId}:resident-invite`.
6. Invite the resident through the identity provider.
7. Open a transaction.
8. Upsert the user.
9. Assign the `resident` role in invited status.
10. Create the invitation.
11. Write the `resident.invited` audit event.
12. Return `201`.

Main side effects:

- creates or updates invited resident user
- assigns resident role
- creates invitation
- writes audit event
- triggers identity-provider invitation

### `POST /v1/admin/memberships`

Handler:

- `app/src/modules/resident/interface/handlers/createMembershipHandler.ts`

Controller and service path:

- `app/src/modules/resident/interface/controllers/CreateMembershipController.ts`
- `app/src/modules/resident/application/residentService.ts`

Validation:

- `app/src/modules/admin/interface/http/adminSchemas.ts`

Workflow:

1. Validate membership body.
2. Resolve tenant admin request context.
3. Call `CreateMembershipController`.
4. `ResidentService.createMembership(...)` validates membership dates.
5. Verify the unit exists in the tenant.
6. Open a transaction.
7. Ensure the target user has the `resident` tenant role in active status.
8. Create the membership.
9. Write the `membership.created` audit event.
10. Return `201`.

Main side effects:

- verifies unit exists
- assigns resident tenant role
- creates membership
- writes audit event

### `PATCH /v1/admin/memberships/{membershipId}`

Handler:

- `app/src/modules/resident/interface/handlers/updateMembershipHandler.ts`

Controller and service path:

- `app/src/modules/resident/interface/controllers/UpdateMembershipController.ts`
- `app/src/modules/resident/application/residentService.ts`

Validation:

- `app/src/modules/admin/interface/http/adminSchemas.ts`

Workflow:

1. Validate patch body and `membershipId`.
2. Resolve tenant admin request context.
3. Call `UpdateMembershipController`.
4. `ResidentService.updateMembership(...)` validates the `endsAt` value.
5. Open a transaction.
6. Update membership fields.
7. Write the `membership.updated` audit event.
8. Return `204`.

Main side effects:

- updates membership
- writes audit event

## Response Shapes

Current response statuses by endpoint type:

- reads return `200`
- creates and invitations return `201`
- patch updates that do not return resource bodies return `204`

For object bodies, `responseHandler` serializes the final payload as:

```json
{
  "body": {
    "...": "endpoint result"
  }
}
```

## Main Files Involved

Shared runtime and auth:

- `app/src/core/http/requestContext.ts`
- `app/src/core/auth/requestContextService.ts`
- `app/src/core/middleware/requestHandler.ts`
- `app/src/core/middleware/requestValidator.ts`
- `app/src/core/middleware/responseHandler.ts`

Tenant module:

- `app/src/modules/tenant/interface/handlers/createTenantHandler.ts`
- `app/src/modules/tenant/interface/handlers/inviteTenantAdminHandler.ts`
- `app/src/modules/tenant/interface/controllers/CreateTenantController.ts`
- `app/src/modules/tenant/interface/controllers/InviteTenantAdminController.ts`
- `app/src/modules/tenant/application/handlers/CreateTenantCommandHandler.ts`
- `app/src/modules/tenant/application/handlers/InviteTenantAdminCommandHandler.ts`
- `app/src/modules/tenant/infrastructure/tenantService.ts`
- `app/src/modules/tenant/interface/http/schemas.ts`

Auth module:

- `app/src/modules/auth/interface/handlers/getCurrentActorHandler.ts`
- `app/src/modules/auth/interface/controllers/GetCurrentActorController.ts`
- `app/src/modules/auth/application/currentActorService.ts`

Property module:

- `app/src/modules/property/interface/handlers/createPropertyHandler.ts`
- `app/src/modules/property/interface/handlers/listPropertiesHandler.ts`
- `app/src/modules/property/interface/handlers/updatePropertyHandler.ts`
- `app/src/modules/property/interface/handlers/createUnitHandler.ts`
- `app/src/modules/property/interface/handlers/listUnitsHandler.ts`
- `app/src/modules/property/interface/handlers/updateUnitHandler.ts`
- `app/src/modules/property/interface/controllers/CreatePropertyController.ts`
- `app/src/modules/property/interface/controllers/ListPropertiesController.ts`
- `app/src/modules/property/interface/controllers/UpdatePropertyController.ts`
- `app/src/modules/property/interface/controllers/CreateUnitController.ts`
- `app/src/modules/property/interface/controllers/ListUnitsController.ts`
- `app/src/modules/property/interface/controllers/UpdateUnitController.ts`
- `app/src/modules/property/application/propertyService.ts`

Resident module:

- `app/src/modules/resident/interface/handlers/inviteResidentHandler.ts`
- `app/src/modules/resident/interface/handlers/createMembershipHandler.ts`
- `app/src/modules/resident/interface/handlers/updateMembershipHandler.ts`
- `app/src/modules/resident/interface/controllers/InviteResidentController.ts`
- `app/src/modules/resident/interface/controllers/CreateMembershipController.ts`
- `app/src/modules/resident/interface/controllers/UpdateMembershipController.ts`
- `app/src/modules/resident/application/residentService.ts`

Route declarations:

- `terraform/main.tf`
