import { inject, injectable } from 'inversify';
import { RequestContext } from '@src/core/domain/types';
import ILogger from '@src/core/utils/ILogger';
import { PropertyService } from '../../application/propertyService';
import types from '../../../admin/config/types';

@injectable()
export default class UpdatePropertyController {
  constructor(
    @inject(types.Logger) private logger: ILogger,
    @inject(types.PropertyService) private propertyService: PropertyService
  ) {}

  async execute(input: {
    tenantId: string;
    propertyId: string;
    name?: string;
    code?: string;
    status?: string;
    address?: Record<string, unknown>;
    actor: RequestContext;
  }) {
    this.logger.info('Updating property', { tenantId: input.tenantId, propertyId: input.propertyId });
    return this.propertyService.updateProperty(input);
  }
}
