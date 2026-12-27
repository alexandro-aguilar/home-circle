export type ActorType = 'user';

export type PlatformRole = 'platform_admin';

export type TenantRole = 'tenant_admin' | 'resident';

export type AnyRole = PlatformRole | TenantRole;

export type TenantEntityStatus = 'active' | 'inactive' | 'invited' | 'disabled';

export interface TenantScopedEntity {
  id: string;
  tenantId: string;
  status: TenantEntityStatus;
  createdAt: string;
  updatedAt: string;
}

export interface RequestContext {
  requestId: string;
  actorId: string;
  actorType: ActorType;
  email: string;
  tenantId?: string;
  roles: AnyRole[];
}

export interface AuditEvent {
  tenantId?: string;
  actorId?: string;
  action: string;
  resourceType: string;
  resourceId: string;
  timestamp: string;
  metadata: Record<string, unknown>;
}

export interface AuthenticatedIdentityClaims {
  sub: string;
  email: string;
  emailVerified?: boolean;
}

export interface UserRecord {
  id: string;
  email: string;
  displayName?: string | null;
  cognitoSubject?: string | null;
  status: TenantEntityStatus;
  createdAt: string;
  updatedAt: string;
}

export interface TenantRoleRecord {
  id: string;
  tenantId: string;
  userId: string;
  role: TenantRole;
  status: TenantEntityStatus;
}

export interface AccessProfile {
  user: UserRecord;
  platformRoles: PlatformRole[];
  tenantRoles: TenantRoleRecord[];
}
