import { inject, injectable } from 'inversify';
import { RequestContext } from '@src/core/domain/types';
import ILogger from '@src/core/utils/ILogger';
import { ResidentService } from '../../infrastructure/ResidentService';
import types from '../../config/types';

@injectable()
export default class UpdateMembershipController {
  constructor(
    @inject(types.Logger) private logger: ILogger,
    @inject(types.ResidentService) private residentService: ResidentService
  ) {}

  async execute(input: {
    tenantId: string;
    membershipId: string;
    status?: string;
    endsAt?: string | null;
    actor?: RequestContext;
  }) {
    this.logger.info('Updating membership', { tenantId: input.tenantId, membershipId: input.membershipId });
    return this.residentService.updateMembership(input);
  }
}
