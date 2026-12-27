import { RequestContext } from '@src/core/domain/types';

export type CreateTenantAdminInput = {
  email: string;
  displayName?: string;
};

export default class CreateTenantCommand {
  constructor(
    public readonly name: string,
    public readonly slug: string | undefined,
    public readonly settings: Record<string, unknown> | undefined,
    public readonly admin: CreateTenantAdminInput,
    public readonly actor: RequestContext,
    public readonly idempotencyKey?: string
  ) {}
}
