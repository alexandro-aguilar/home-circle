import { RequestContext } from '@src/core/domain/types';

export default class InviteTenantAdminCommand {
  constructor(
    public readonly tenantId: string,
    public readonly email: string,
    public readonly displayName: string | undefined,
    public readonly actor: RequestContext,
    public readonly idempotencyKey?: string
  ) {}
}
