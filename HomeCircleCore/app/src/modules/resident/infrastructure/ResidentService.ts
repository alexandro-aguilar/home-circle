import type { RequestContext } from '../../../core/domain/types';
import { AuditRepository } from '../../../core/audit/auditRepository';
import { badRequest, notFound } from '../../../core/errors/appError';
import type { IdentityProvider } from '../../../core/identity/identityProvider';
import { IdempotencyService } from '../../../core/idempotency/idempotencyService';
import type { Database } from '../../../core/persistence/database';
import { AccessRepository } from '../../../core/users/accessRepository';

export interface InviteResidentInput {
  tenantId: string;
  email: string;
  displayName?: string;
  actor?: RequestContext;
  idempotencyKey?: string;
}

export interface CreateMembershipInput {
  tenantId: string;
  userId: string;
  unitId: string;
  role: string;
  startsAt?: string;
  endsAt?: string;
  actor?: RequestContext;
}

export interface UpdateMembershipInput {
  tenantId: string;
  membershipId: string;
  status?: string;
  endsAt?: string | null;
  actor?: RequestContext;
}

export function validateMembershipDates(startsAt?: string, endsAt?: string): void {
  if (startsAt && Number.isNaN(Date.parse(startsAt))) {
    throw badRequest('startsAt must be a valid ISO date.');
  }

  if (endsAt && Number.isNaN(Date.parse(endsAt))) {
    throw badRequest('endsAt must be a valid ISO date.');
  }

  if (startsAt && endsAt && new Date(endsAt) < new Date(startsAt)) {
    throw badRequest('endsAt cannot be earlier than startsAt.');
  }
}

export class ResidentService {
  private readonly db: Database;

  private readonly identityProvider: IdentityProvider;

  private readonly idempotencyService: IdempotencyService;

  constructor(db: Database, identityProvider: IdentityProvider, idempotencyService: IdempotencyService) {
    this.db = db;
    this.identityProvider = identityProvider;
    this.idempotencyService = idempotencyService;
  }

  async inviteResident(input: InviteResidentInput): Promise<{ invitationId: string; email: string }> {
    const result = await this.idempotencyService.execute({
      scope: `tenant:${input.tenantId}:resident-invite`,
      key: input.idempotencyKey,
      payload: {
        tenantId: input.tenantId,
        email: input.email,
      },
      action: async () => {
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
            role: 'resident',
            status: 'invited',
          });

          const invitation = await txAccessRepository.createInvitation({
            tenantId: input.tenantId,
            email: input.email,
            roleScope: 'tenant',
            role: 'resident',
            cognitoUsername: invite.username,
            invitedByUserId: input.actor?.actorId,
          });

          await txAuditRepository.record({
            tenantId: input.tenantId,
            actorId: input.actor?.actorId,
            action: 'resident.invited',
            resourceType: 'resident_invitation',
            resourceId: invitation.id,
            timestamp: new Date().toISOString(),
            metadata: {
              email: input.email,
            },
          });

          return {
            invitationId: invitation.id,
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

  async createMembership(input: CreateMembershipInput): Promise<{ id: string }> {
    validateMembershipDates(input.startsAt, input.endsAt);

    const unit = await this.db.query<{ id: string }>('select id from units where id = $1 and tenant_id = $2 limit 1', [
      input.unitId,
      input.tenantId,
    ]);
    if (unit.rowCount === 0) {
      throw notFound('Unit was not found.');
    }

    return this.db.withTransaction(async (tx) => {
      const txAccessRepository = new AccessRepository(tx);
      const txAuditRepository = new AuditRepository(tx);
      await txAccessRepository.assignTenantRole({
        tenantId: input.tenantId,
        userId: input.userId,
        role: 'resident',
        status: 'active',
      });

      const membership = await txAccessRepository.createMembership({
        tenantId: input.tenantId,
        unitId: input.unitId,
        userId: input.userId,
        role: input.role,
        status: 'active',
        startsAt: input.startsAt,
        endsAt: input.endsAt,
      });

      await txAuditRepository.record({
        tenantId: input.tenantId,
        actorId: input.actor?.actorId,
        action: 'membership.created',
        resourceType: 'membership',
        resourceId: membership.id,
        timestamp: new Date().toISOString(),
        metadata: {
          unitId: input.unitId,
          userId: input.userId,
        },
      });

      return membership;
    });
  }

  async updateMembership(input: UpdateMembershipInput): Promise<{ id: string }> {
    validateMembershipDates(undefined, input.endsAt ?? undefined);

    return this.db.withTransaction(async (tx) => {
      const txAccessRepository = new AccessRepository(tx);
      const txAuditRepository = new AuditRepository(tx);
      const membership = await txAccessRepository.updateMembership({
        tenantId: input.tenantId,
        membershipId: input.membershipId,
        status: input.status,
        endsAt: input.endsAt,
      });

      await txAuditRepository.record({
        tenantId: input.tenantId,
        actorId: input.actor?.actorId,
        action: 'membership.updated',
        resourceType: 'membership',
        resourceId: membership.id,
        timestamp: new Date().toISOString(),
        metadata: {},
      });

      return membership;
    });
  }
}
