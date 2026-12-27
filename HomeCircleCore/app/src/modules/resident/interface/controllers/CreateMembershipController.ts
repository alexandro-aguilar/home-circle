import { inject, injectable } from 'inversify';
import { RequestContext } from '@src/core/domain/types';
import ILogger from '@src/core/utils/ILogger';
import { ResidentService } from '../../infrastructure/ResidentService';
import types from '../../config/types';

@injectable()
export default class CreateMembershipController {
  constructor(
    @inject(types.Logger) private logger: ILogger,
    @inject(types.ResidentService) private residentService: ResidentService
  ) {}

  async execute(input: {
    tenantId: string;
    userId: string;
    unitId: string;
    role: string;
    startsAt?: string;
    endsAt?: string;
    actor?: RequestContext;
  }) {
    this.logger.info('Creating membership', { tenantId: input.tenantId, userId: input.userId, unitId: input.unitId });
    return this.residentService.createMembership(input);
  }
}
