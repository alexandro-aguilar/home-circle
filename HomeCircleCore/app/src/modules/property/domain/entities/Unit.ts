import BaseEntity from '../../../../core/domain/entities/BaseEntity';
import type UnitDto from '../dtos/UnitDto';

export default class Unit extends BaseEntity<UnitDto> {
  constructor(
    private readonly id: string,
    private readonly tenantId: string,
    private readonly propertyId: string,
    private readonly code: string,
    private readonly status: string,
    private readonly occupancyStatus: string
  ) {
    super();
  }

  toDto(): UnitDto {
    return {
      id: this.id,
      tenantId: this.tenantId,
      propertyId: this.propertyId,
      code: this.code,
      status: this.status,
      occupancyStatus: this.occupancyStatus,
    };
  }
}
