import { inject, injectable } from 'inversify';
import types from '../../config/types';
import ILogger from '@src/core/utils/ILogger';
import InviteTenantAdminCommandHandler from '../../application/handlers/InviteTenantAdminCommandHandler';
import InviteTenantAdminCommand from '../../application/commands/InviteTenantAdminCommand';
import { RequestContext } from '@src/core/domain/types';

@injectable()
export default class InviteTenantAdminController {
  constructor(
    @inject(types.Logger) private logger: ILogger,
    @inject(types.InviteTenantAdminCommandHandler)
    private inviteTenantAdminCommandHandler: InviteTenantAdminCommandHandler
  ) {}

  async execute(input: {
    tenantId: string;
    email: string;
    displayName?: string;
    actor: RequestContext;
    idempotencyKey?: string;
  }) {
    this.logger.info('Inviting tenant admin', { tenantId: input.tenantId, email: input.email });
    const command = new InviteTenantAdminCommand(
      input.tenantId,
      input.email,
      input.displayName,
      input.actor,
      input.idempotencyKey
    );
    return await this.inviteTenantAdminCommandHandler.execute(command);
  }
}
