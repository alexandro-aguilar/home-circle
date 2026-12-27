import { inject, injectable } from 'inversify';
import { RequestContext } from '@src/core/domain/types';
import ILogger from '@src/core/utils/ILogger';
import { PropertyService } from '../../application/propertyService';
import types from '../../../admin/config/types';

@injectable()
export default class CreateUnitController {
  constructor(
    @inject(types.Logger) private logger: ILogger,
    @inject(types.PropertyService) private propertyService: PropertyService
  ) {}

  async execute(input: {
    tenantId: string;
    propertyId: string;
    code: string;
    building?: string;
    floor?: string;
    status?: string;
    occupancyStatus?: string;
    metadata?: Record<string, unknown>;
    actor: RequestContext;
    idempotencyKey?: string;
  }) {
    this.logger.info('Creating unit', { tenantId: input.tenantId, propertyId: input.propertyId, code: input.code });
    return this.propertyService.createUnit(input);
  }
}
