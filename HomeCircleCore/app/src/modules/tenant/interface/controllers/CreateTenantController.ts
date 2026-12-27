import { inject, injectable } from 'inversify';
import types from '../../config/types';
import ILogger from '@src/core/utils/ILogger';
import CreateTenantCommand, { CreateTenantAdminInput } from '../../application/commands/CreateTenantCommand';
import CreateTenantCommandHandler from '../../application/handlers/CreateTenantCommandHandler';
import { RequestContext } from '@src/core/domain/types';

@injectable()
export default class CreateTenantController {
  constructor(
    @inject(types.Logger) private logger: ILogger,
    @inject(types.CreateTenantCommandHandler) private createTenantCommandHandler: CreateTenantCommandHandler
  ) {}

  async execute(input: {
    name: string;
    slug?: string;
    settings?: Record<string, unknown>;
    admin: CreateTenantAdminInput;
    actor: RequestContext;
    idempotencyKey?: string;
  }) {
    this.logger.info('Creating tenant', {
      name: input.name,
      slug: input.slug,
      adminEmail: input.admin.email,
    });

    const command = new CreateTenantCommand(
      input.name,
      input.slug,
      input.settings,
      input.admin,
      input.actor,
      input.idempotencyKey
    );

    return await this.createTenantCommandHandler.execute(command);
  }
}
