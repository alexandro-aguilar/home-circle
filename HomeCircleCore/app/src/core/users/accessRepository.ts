import { randomUUID } from 'crypto';
import type { AccessProfile, PlatformRole, TenantRole, TenantRoleRecord, UserRecord } from '../domain/types';
import type { Queryable } from '../persistence/database';
import BadRequestException from '../domain/exceptions/BadRequestException';

interface UserRow {
  id: string;
  email: string;
  display_name: string | null;
  cognito_subject: string | null;
  status: string;
  created_at: string;
  updated_at: string;
}

interface TenantRoleRow {
  id: string;
  tenant_id: string;
  user_id: string;
  role: TenantRole;
  status: string;
}

interface PlatformRoleRow {
  role: PlatformRole;
}

interface UserInvitationRow {
  id: string;
  tenant_id: string | null;
  email: string;
  role_scope: string;
  role: string;
  status: string;
  cognito_username: string | null;
  invited_by_user_id: string | null;
  expires_at: string | null;
  accepted_at: string | null;
  created_at: string;
}

export interface CreateInvitationInput {
  tenantId?: string;
  email: string;
  roleScope: 'platform' | 'tenant';
  role: string;
  cognitoUsername?: string;
  invitedByUserId?: string;
  expiresAt?: string;
}

export interface CreateMembershipInput {
  tenantId: string;
  unitId: string;
  userId: string;
  role: string;
  status: string;
  startsAt?: string;
  endsAt?: string;
}

export class AccessRepository {
  private readonly db: Queryable;

  constructor(db: Queryable) {
    this.db = db;
  }

  async upsertUser(input: {
    email: string;
    displayName?: string;
    cognitoSubject?: string;
    status?: string;
  }): Promise<UserRecord> {
    const normalizedEmail = input.email.trim().toLowerCase();
    const result = await this.db.query<UserRow>(
      `
        insert into users (id, email, display_name, cognito_subject, status, created_at, updated_at)
        values ($1, $2, $3, $4, $5, now(), now())
        on conflict (email)
        do update set
          display_name = coalesce(excluded.display_name, users.display_name),
          cognito_subject = coalesce(excluded.cognito_subject, users.cognito_subject),
          status = excluded.status,
          updated_at = now()
        returning id, email, display_name, cognito_subject, status, created_at, updated_at
      `,
      [randomUUID(), normalizedEmail, input.displayName ?? null, input.cognitoSubject ?? null, input.status ?? 'active']
    );

    return this.mapUser(result.rows[0]);
  }

  async findAccessProfileByIdentity(identity: {
    email: string;
    cognitoSubject: string;
  }): Promise<AccessProfile | undefined> {
    const userResult = await this.db.query<UserRow>(
      `
        select id, email, display_name, cognito_subject, status, created_at, updated_at
        from users
        where cognito_subject = $1 or lower(email) = lower($2)
        limit 1
      `,
      [identity.cognitoSubject, identity.email]
    );

    if (userResult.rowCount === 0) {
      return undefined;
    }

    const user = this.mapUser(userResult.rows[0]);
    if (!user.cognitoSubject && identity.cognitoSubject) {
      await this.db.query(
        `
          update users
          set cognito_subject = $2, updated_at = now()
          where id = $1
        `,
        [user.id, identity.cognitoSubject]
      );
      user.cognitoSubject = identity.cognitoSubject;
    }

    const [platformRoles, tenantRoles] = await Promise.all([
      this.db.query<PlatformRoleRow>(
        `
          select role
          from platform_roles
          where user_id = $1
        `,
        [user.id]
      ),
      this.db.query<TenantRoleRow>(
        `
          select id, tenant_id, user_id, role, status
          from tenant_roles
          where user_id = $1
        `,
        [user.id]
      ),
    ]);

    return {
      user,
      platformRoles: platformRoles.rows.map((row) => row.role),
      tenantRoles: tenantRoles.rows.map((row) => ({
        id: row.id,
        tenantId: row.tenant_id,
        userId: row.user_id,
        role: row.role,
        status: row.status as TenantRoleRecord['status'],
      })),
    };
  }

  async assignPlatformRole(userId: string, role: PlatformRole): Promise<void> {
    await this.db.query(
      `
        insert into platform_roles (user_id, role, created_at)
        values ($1, $2, now())
        on conflict do nothing
      `,
      [userId, role]
    );
  }

  async assignTenantRole(input: { tenantId: string; userId: string; role: TenantRole; status: string }): Promise<void> {
    await this.db.query(
      `
        insert into tenant_roles (id, tenant_id, user_id, role, status, created_at, updated_at)
        values ($1, $2, $3, $4, $5, now(), now())
        on conflict (tenant_id, user_id, role)
        do update set
          status = excluded.status,
          updated_at = now()
      `,
      [randomUUID(), input.tenantId, input.userId, input.role, input.status]
    );
  }

  async createInvitation(input: CreateInvitationInput): Promise<UserInvitationRow> {
    const result = await this.db.query<UserInvitationRow>(
      `
        insert into user_invitations
          (id, tenant_id, email, role_scope, role, status, cognito_username, invited_by_user_id, expires_at, created_at)
        values
          ($1, $2, $3, $4, $5, 'invited', $6, $7, $8, now())
        returning id, tenant_id, email, role_scope, role, status, cognito_username, invited_by_user_id, expires_at, accepted_at, created_at
      `,
      [
        randomUUID(),
        input.tenantId ?? null,
        input.email.trim().toLowerCase(),
        input.roleScope,
        input.role,
        input.cognitoUsername ?? null,
        input.invitedByUserId ?? null,
        input.expiresAt ?? null,
      ]
    );

    return result.rows[0];
  }

  async createMembership(input: CreateMembershipInput): Promise<{ id: string }> {
    const existing = await this.db.query<{ id: string }>(
      `
        select id
        from memberships
        where tenant_id = $1
          and unit_id = $2
          and user_id = $3
          and status = 'active'
        limit 1
      `,
      [input.tenantId, input.unitId, input.userId]
    );

    if (existing.rowCount > 0) {
      throw new BadRequestException('An active membership already exists for this resident and unit.');
    }

    const result = await this.db.query<{ id: string }>(
      `
        insert into memberships
          (id, tenant_id, unit_id, user_id, role, status, starts_at, ends_at, created_at, updated_at)
        values
          ($1, $2, $3, $4, $5, $6, $7, $8, now(), now())
        returning id
      `,
      [
        randomUUID(),
        input.tenantId,
        input.unitId,
        input.userId,
        input.role,
        input.status,
        input.startsAt ?? null,
        input.endsAt ?? null,
      ]
    );

    return result.rows[0];
  }

  async updateMembership(input: {
    tenantId: string;
    membershipId: string;
    status?: string;
    endsAt?: string | null;
  }): Promise<{ id: string }> {
    const result = await this.db.query<{ id: string }>(
      `
        update memberships
        set
          status = coalesce($3, status),
          ends_at = coalesce($4, ends_at),
          updated_at = now()
        where id = $1 and tenant_id = $2
        returning id
      `,
      [input.membershipId, input.tenantId, input.status ?? null, input.endsAt ?? null]
    );

    if (result.rowCount === 0) {
      throw new BadRequestException('Membership was not found for this tenant.');
    }

    return result.rows[0];
  }

  private mapUser(row: UserRow): UserRecord {
    return {
      id: row.id,
      email: row.email,
      displayName: row.display_name,
      cognitoSubject: row.cognito_subject,
      status: row.status as UserRecord['status'],
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    };
  }
}
