import { randomUUID } from 'crypto';
import { eq } from 'drizzle-orm';
import type { RequestContext } from '../../../core/domain/types';
import { AuditRepository } from '../../../core/audit/auditRepository';
import { tenants } from '../../../core/infrastructure/database/schema';
import type { IdentityProvider } from '../../../core/identity/identityProvider';
import { IdempotencyService } from '../../../core/idempotency/idempotencyService';
import type { Database } from '../../../core/persistence/database';
import { AccessRepository } from '../../../core/users/accessRepository';
import NotFoundException from '@src/core/domain/exceptions/NotFoundException';
import BadRequestException from '@src/core/domain/exceptions/BadRequestException';

export interface CreateTenantInput {
  name: string;
  slug?: string;
  settings?: Record<string, unknown>;
  admin: {
    email: string;
    displayName?: string;
  };
  actor: RequestContext;
  idempotencyKey?: string;
}

export interface InviteTenantAdminInput {
  tenantId: string;
  email: string;
  displayName?: string;
  actor: RequestContext;
  idempotencyKey?: string;
}

export function normalizeSlug(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 64);
}

export class TenantService {
  private readonly db: Database;

  private readonly identityProvider: IdentityProvider;

  private readonly idempotencyService: IdempotencyService;

  constructor(db: Database, identityProvider: IdentityProvider, idempotencyService: IdempotencyService) {
    this.db = db;
    this.identityProvider = identityProvider;
    this.idempotencyService = idempotencyService;
  }

  async createTenant(
    input: CreateTenantInput
  ): Promise<{ tenant: { id: string; name: string; slug: string; status: string } }> {
    const slug = normalizeSlug(input.slug ?? input.name);
    const tenantName = input.name.trim();

    const result = await this.idempotencyService.execute({
      scope: 'platform:create-tenant',
      key: input.idempotencyKey,
      payload: {
        name: tenantName,
        slug,
        adminEmail: input.admin.email,
      },
      action: async () => {
        const invite = await this.identityProvider.inviteUser({
          email: input.admin.email,
          displayName: input.admin.displayName,
        });

        const result = await this.db.withTransaction(async (tx) => {
          const existing = await tx.drizzle
            .select({ id: tenants.id })
            .from(tenants)
            .where(eq(tenants.slug, slug))
            .limit(1);
          if (existing.length > 0) {
            throw new BadRequestException('A tenant with this slug already exists.');
          }

          const tenantId = randomUUID();
          const timestamp = new Date().toISOString();
          await tx.drizzle.insert(tenants).values({
            id: tenantId,
            name: tenantName,
            slug,
            status: 'active',
            settings: input.settings ?? {},
            createdAt: timestamp,
            updatedAt: timestamp,
          });

          const txAccessRepository = new AccessRepository(tx);
          const txAuditRepository = new AuditRepository(tx);
          const adminUser = await txAccessRepository.upsertUser({
            email: input.admin.email,
            displayName: input.admin.displayName,
            status: 'invited',
          });

          await txAccessRepository.assignTenantRole({
            tenantId,
            userId: adminUser.id,
            role: 'tenant_admin',
            status: 'invited',
          });
          await txAccessRepository.createInvitation({
            tenantId,
            email: input.admin.email,
            roleScope: 'tenant',
            role: 'tenant_admin',
            cognitoUsername: invite.username,
            invitedByUserId: input.actor.actorId,
          });

          await txAuditRepository.record({
            tenantId,
            actorId: input.actor.actorId,
            action: 'tenant.created',
            resourceType: 'tenant',
            resourceId: tenantId,
            timestamp: new Date().toISOString(),
            metadata: {
              tenantName: input.name,
              slug,
              initialAdminEmail: input.admin.email,
            },
          });

          return {
            tenant: {
              id: tenantId,
              name: tenantName,
              slug,
              status: 'active',
            },
          };
        });

        return {
          statusCode: 201,
          body: result,
          resourceId: result.tenant.id,
        };
      },
    });

    return result.body;
  }

  async inviteTenantAdmin(
    input: InviteTenantAdminInput
  ): Promise<{ invitationId: string; tenantId: string; email: string }> {
    const result = await this.idempotencyService.execute({
      scope: `platform:tenant-admin-invite:${input.tenantId}`,
      key: input.idempotencyKey,
      payload: {
        tenantId: input.tenantId,
        email: input.email,
      },
      action: async () => {
        const tenant = await this.db.drizzle
          .select({ id: tenants.id, name: tenants.name })
          .from(tenants)
          .where(eq(tenants.id, input.tenantId))
          .limit(1);

        if (tenant.length === 0) {
          throw new NotFoundException('Tenant was not found.');
        }

        const invite = await this.identityProvider.inviteUser({
          email: input.email,
          displayName: input.displayName,
        });

        const result = await this.db.withTransaction(async (tx) => {
          const txAccessRepository = new AccessRepository(tx);
          const txAuditRepository = new AuditRepository(tx);
          const user = await txAccessRepository.upsertUser({
            email: input.email,
            displayName: input.displayName,
            status: 'invited',
          });

          await txAccessRepository.assignTenantRole({
            tenantId: input.tenantId,
            userId: user.id,
            role: 'tenant_admin',
            status: 'invited',
          });

          const invitation = await txAccessRepository.createInvitation({
            tenantId: input.tenantId,
            email: input.email,
            roleScope: 'tenant',
            role: 'tenant_admin',
            cognitoUsername: invite.username,
            invitedByUserId: input.actor.actorId,
          });

          await txAuditRepository.record({
            tenantId: input.tenantId,
            actorId: input.actor.actorId,
            action: 'tenant.admin_invited',
            resourceType: 'tenant_admin_invitation',
            resourceId: invitation.id,
            timestamp: new Date().toISOString(),
            metadata: {
              email: input.email,
            },
          });

          return {
            invitationId: invitation.id,
            tenantId: input.tenantId,
            email: input.email.trim().toLowerCase(),
          };
        });

        return {
          statusCode: 201,
          body: result,
          resourceId: result.invitationId,
        };
      },
    });

    return result.body;
  }
}
