import { inject, injectable } from 'inversify';
import { RequestContext } from '@src/core/domain/types';
import ILogger from '@src/core/utils/ILogger';
import { PropertyService } from '../../application/propertyService';
import types from '../../../admin/config/types';

@injectable()
export default class CreatePropertyController {
  constructor(
    @inject(types.Logger) private logger: ILogger,
    @inject(types.PropertyService) private propertyService: PropertyService
  ) {}

  async execute(input: {
    tenantId: string;
    name: string;
    code: string;
    address?: Record<string, unknown>;
    actor: RequestContext;
    idempotencyKey?: string;
  }) {
    this.logger.info('Creating property', { tenantId: input.tenantId, code: input.code });
    return this.propertyService.createProperty(input);
  }
}
