import { inject, injectable } from 'inversify';
import { RequestContext } from '@src/core/domain/types';
import ILogger from '@src/core/utils/ILogger';
import { CurrentActorService } from '../../application/currentActorService';
import types from '../../../admin/config/types';

@injectable()
export default class GetCurrentActorController {
  constructor(
    @inject(types.Logger) private logger: ILogger,
    @inject(types.CurrentActorService) private currentActorService: CurrentActorService
  ) {}

  async execute(requestContext: RequestContext) {
    this.logger.info('Fetching current actor', { actorId: requestContext.actorId, tenantId: requestContext.tenantId });
    return this.currentActorService.getCurrentActor(requestContext);
  }
}
