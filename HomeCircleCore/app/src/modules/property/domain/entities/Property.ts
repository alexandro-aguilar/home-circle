import BaseEntity from '../../../../core/domain/entities/BaseEntity';
import type PropertyDto from '../dtos/PropertyDto';

export default class Property extends BaseEntity<PropertyDto> {
  constructor(
    private readonly id: string,
    private readonly tenantId: string,
    private readonly name: string,
    private readonly code: string,
    private readonly status: string
  ) {
    super();
  }

  toDto(): PropertyDto {
    return {
      id: this.id,
      tenantId: this.tenantId,
      name: this.name,
      code: this.code,
      status: this.status,
    };
  }
}
