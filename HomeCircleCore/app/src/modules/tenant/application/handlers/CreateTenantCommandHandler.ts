import { inject, injectable } from 'inversify';
import types from '../../config/types';
import ILogger from '@src/core/utils/ILogger';
import { TenantService } from '../../infrastructure/tenantService';
import CreateTenantCommand from '../commands/CreateTenantCommand';

@injectable()
export default class CreateTenantCommandHandler {
  constructor(
    @inject(types.Logger) private logger: ILogger,
    @inject(types.TenantService) private tenantService: TenantService
  ) {}

  async execute(
    command: CreateTenantCommand
  ): Promise<{ tenant: { id: string; name: string; slug: string; status: string } }> {
    this.logger.info('Executing CreateTenantCommand', { name: command.name, slug: command.slug });

    const result = await this.tenantService.createTenant({
      name: command.name,
      slug: command.slug,
      settings: command.settings,
      admin: command.admin,
      actor: command.actor,
      idempotencyKey: command.idempotencyKey,
    });

    this.logger.info('CreateTenantCommand executed successfully', {
      tenantId: result.tenant.id,
      slug: result.tenant.slug,
    });

    return result;
  }
}
