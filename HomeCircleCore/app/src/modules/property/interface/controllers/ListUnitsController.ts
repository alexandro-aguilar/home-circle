import { inject, injectable } from 'inversify';
import ILogger from '@src/core/utils/ILogger';
import { PropertyService } from '../../application/propertyService';
import types from '../../../admin/config/types';

@injectable()
export default class ListUnitsController {
  constructor(
    @inject(types.Logger) private logger: ILogger,
    @inject(types.PropertyService) private propertyService: PropertyService
  ) {}

  async execute(input: { tenantId: string; propertyId?: string }) {
    this.logger.info('Listing units', { tenantId: input.tenantId, propertyId: input.propertyId });
    return this.propertyService.listUnits(input.tenantId, input.propertyId);
  }
}
