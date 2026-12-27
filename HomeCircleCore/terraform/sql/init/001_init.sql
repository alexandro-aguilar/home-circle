create extension if not exists "uuid-ossp";

create table if not exists tenants (
  id uuid primary key,
  name text not null,
  slug text not null unique,
  status text not null,
  settings jsonb not null default '{}'::jsonb,
  created_at timestamptz not null,
  updated_at timestamptz not null
);

create table if not exists users (
  id uuid primary key,
  email text not null unique,
  display_name text null,
  cognito_subject text null unique,
  status text not null,
  created_at timestamptz not null,
  updated_at timestamptz not null
);

create table if not exists platform_roles (
  user_id uuid not null references users(id),
  role text not null,
  created_at timestamptz not null,
  primary key (user_id, role)
);

create table if not exists tenant_roles (
  id uuid primary key,
  tenant_id uuid not null references tenants(id),
  user_id uuid not null references users(id),
  role text not null,
  status text not null,
  created_at timestamptz not null,
  updated_at timestamptz not null,
  unique (tenant_id, user_id, role)
);

create table if not exists properties (
  id uuid primary key,
  tenant_id uuid not null references tenants(id),
  name text not null,
  code text not null,
  address jsonb not null default '{}'::jsonb,
  status text not null,
  created_at timestamptz not null,
  updated_at timestamptz not null,
  unique (tenant_id, code)
);

create table if not exists units (
  id uuid primary key,
  tenant_id uuid not null references tenants(id),
  property_id uuid not null references properties(id),
  code text not null,
  building text null,
  floor text null,
  status text not null,
  occupancy_status text not null,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null,
  updated_at timestamptz not null,
  unique (tenant_id, property_id, code)
);

create table if not exists user_invitations (
  id uuid primary key,
  tenant_id uuid null references tenants(id),
  email text not null,
  role_scope text not null,
  role text not null,
  status text not null,
  cognito_username text null,
  invited_by_user_id uuid null references users(id),
  expires_at timestamptz null,
  accepted_at timestamptz null,
  created_at timestamptz not null
);

create table if not exists memberships (
  id uuid primary key,
  tenant_id uuid not null references tenants(id),
  unit_id uuid not null references units(id),
  user_id uuid not null references users(id),
  role text not null,
  status text not null,
  starts_at timestamptz null,
  ends_at timestamptz null,
  created_at timestamptz not null,
  updated_at timestamptz not null
);

create table if not exists audit_events (
  id uuid primary key,
  tenant_id uuid null references tenants(id),
  actor_user_id uuid null references users(id),
  action text not null,
  resource_type text not null,
  resource_id text not null,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null
);

create table if not exists idempotency_records (
  scope text not null,
  key text not null,
  request_hash text not null,
  status_code integer not null,
  response_body jsonb not null,
  resource_id text null,
  created_at timestamptz not null,
  expires_at timestamptz not null,
  primary key (scope, key)
);

create index if not exists idx_tenant_roles_tenant_id on tenant_roles (tenant_id);
create index if not exists idx_properties_tenant_id on properties (tenant_id);
create index if not exists idx_units_tenant_id on units (tenant_id);
create index if not exists idx_memberships_tenant_id on memberships (tenant_id);
create index if not exists idx_audit_events_tenant_id on audit_events (tenant_id);
