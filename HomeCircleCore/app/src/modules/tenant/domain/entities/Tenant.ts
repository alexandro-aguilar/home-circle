import BaseEntity from '../../../../core/domain/entities/BaseEntity';
import type TenantDto from '../dtos/TenantDto';

export default class Tenant extends BaseEntity<TenantDto> {
  constructor(
    private readonly id: string,
    private readonly name: string,
    private readonly slug: string,
    private readonly status: string
  ) {
    super();
  }

  toDto(): TenantDto {
    return {
      id: this.id,
      name: this.name,
      slug: this.slug,
      status: this.status,
    };
  }
}
