import { inject, injectable } from 'inversify';
import ILogger from '@src/core/utils/ILogger';
import { PropertyService } from '../../application/propertyService';
import types from '../../../admin/config/types';

@injectable()
export default class ListPropertiesController {
  constructor(
    @inject(types.Logger) private logger: ILogger,
    @inject(types.PropertyService) private propertyService: PropertyService
  ) {}

  async execute(input: { tenantId: string }) {
    this.logger.info('Listing properties', { tenantId: input.tenantId });
    return this.propertyService.listProperties(input.tenantId);
  }
}
