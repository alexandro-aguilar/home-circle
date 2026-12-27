# Roles And Permissions

## Baseline Roles

- `platform_admin`
- `tenant_admin`
- `finance_manager`
- `security_operator`
- `maintenance_operator`
- `resident`
- `vendor`

## Questions To Resolve

- which actions require tenant-level approval
- whether residents can manage guests for other household members
- whether vendors access only assigned work orders or broader property data
- whether finance roles can edit or only post adjustments

## Permission Model Direction

Prefer a role-plus-policy model:

- roles grant default capability bundles
- tenant policies narrow or expand selected actions
- sensitive workflows require explicit audit events
