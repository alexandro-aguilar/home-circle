import BaseEntity from '../../../../core/domain/entities/BaseEntity';
import type MembershipDto from '../dtos/MembershipDto';

export default class Membership extends BaseEntity<MembershipDto> {
  constructor(
    private readonly id: string,
    private readonly tenantId: string,
    private readonly unitId: string,
    private readonly userId: string,
    private readonly role: string,
    private readonly status: string
  ) {
    super();
  }

  toDto(): MembershipDto {
    return {
      id: this.id,
      tenantId: this.tenantId,
      unitId: this.unitId,
      userId: this.userId,
      role: this.role,
      status: this.status,
    };
  }
}
