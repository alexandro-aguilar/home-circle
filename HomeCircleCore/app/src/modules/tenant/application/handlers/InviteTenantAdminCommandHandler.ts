import { inject, injectable } from 'inversify';
import types from '../../config/types';
import ILogger from '@src/core/utils/ILogger';
import { TenantService } from '../../infrastructure/tenantService';
import InviteTenantAdminCommand from '../commands/InviteTenantAdminCommand';

@injectable()
export default class InviteTenantAdminCommandHandler {
  constructor(
    @inject(types.Logger) private logger: ILogger,
    @inject(types.TenantService) private tenantService: TenantService
  ) {}

  async execute(command: InviteTenantAdminCommand): Promise<{ invitationId: string; tenantId: string; email: string }> {
    this.logger.info('Executing InviteTenantAdminCommand', { tenantId: command.tenantId, email: command.email });

    const result = await this.tenantService.inviteTenantAdmin({
      tenantId: command.tenantId,
      email: command.email,
      displayName: command.displayName,
      actor: command.actor,
      idempotencyKey: command.idempotencyKey,
    });

    this.logger.info('InviteTenantAdminCommand executed successfully', {
      tenantId: command.tenantId,
      email: command.email,
    });

    return result;
  }
}
