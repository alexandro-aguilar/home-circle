import { inject, injectable } from 'inversify';
import { RequestContext } from '@src/core/domain/types';
import ILogger from '@src/core/utils/ILogger';
import { ResidentService } from '../../infrastructure/ResidentService';
import types from '../../config/types';

@injectable()
export default class InviteResidentController {
  constructor(
    @inject(types.Logger) private logger: ILogger,
    @inject(types.ResidentService) private residentService: ResidentService
  ) {}

  async execute(input: {
    tenantId: string;
    email: string;
    displayName?: string;
    actor?: RequestContext;
    idempotencyKey?: string;
  }) {
    this.logger.info('Inviting resident', { tenantId: input.tenantId, email: input.email });
    return this.residentService.inviteResident(input);
  }
}
