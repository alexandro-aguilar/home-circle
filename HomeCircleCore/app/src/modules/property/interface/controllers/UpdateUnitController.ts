import { inject, injectable } from 'inversify';
import { RequestContext } from '@src/core/domain/types';
import ILogger from '@src/core/utils/ILogger';
import { PropertyService } from '../../application/propertyService';
import types from '../../../admin/config/types';

@injectable()
export default class UpdateUnitController {
  constructor(
    @inject(types.Logger) private logger: ILogger,
    @inject(types.PropertyService) private propertyService: PropertyService
  ) {}

  async execute(input: {
    tenantId: string;
    unitId: string;
    code?: string;
    building?: string;
    floor?: string;
    status?: string;
    occupancyStatus?: string;
    metadata?: Record<string, unknown>;
    actor: RequestContext;
  }) {
    this.logger.info('Updating unit', { tenantId: input.tenantId, unitId: input.unitId });
    return this.propertyService.updateUnit(input);
  }
}
