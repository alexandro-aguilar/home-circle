import { randomUUID } from 'crypto';
import type { RequestContext } from '../../../core/domain/types';
import { AuditRepository } from '../../../core/audit/auditRepository';
import { conflict, notFound } from '../../../core/errors/appError';
import { IdempotencyService } from '../../../core/idempotency/idempotencyService';
import type { Database } from '../../../core/persistence/database';

export interface CreatePropertyInput {
  tenantId: string;
  name: string;
  code: string;
  address?: Record<string, unknown>;
  actor: RequestContext;
  idempotencyKey?: string;
}

export interface UpdatePropertyInput {
  tenantId: string;
  propertyId: string;
  name?: string;
  code?: string;
  status?: string;
  address?: Record<string, unknown>;
  actor: RequestContext;
}

export interface CreateUnitInput {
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
}

export interface UpdateUnitInput {
  tenantId: string;
  unitId: string;
  code?: string;
  building?: string;
  floor?: string;
  status?: string;
  occupancyStatus?: string;
  metadata?: Record<string, unknown>;
  actor: RequestContext;
}

export class PropertyService {
  private readonly db: Database;

  private readonly auditRepository: AuditRepository;

  private readonly idempotencyService: IdempotencyService;

  constructor(db: Database, auditRepository: AuditRepository, idempotencyService: IdempotencyService) {
    this.db = db;
    this.auditRepository = auditRepository;
    this.idempotencyService = idempotencyService;
  }

  async createProperty(
    input: CreatePropertyInput
  ): Promise<{ id: string; tenantId: string; name: string; code: string; status: string }> {
    const tenantScopedCode = input.code.trim().toUpperCase();

    const result = await this.idempotencyService.execute({
      scope: `tenant:${input.tenantId}:property:create`,
      key: input.idempotencyKey,
      payload: {
        name: input.name,
        code: tenantScopedCode,
      },
      action: async () => {
        const propertyId = randomUUID();

        try {
          await this.db.query(
            `
              insert into properties (id, tenant_id, name, code, address, status, created_at, updated_at)
              values ($1, $2, $3, $4, $5::jsonb, 'active', now(), now())
            `,
            [propertyId, input.tenantId, input.name.trim(), tenantScopedCode, JSON.stringify(input.address ?? {})]
          );
        } catch (error) {
          throw conflict('A property with this code already exists for the tenant.', error);
        }

        await this.auditRepository.record({
          tenantId: input.tenantId,
          actorId: input.actor.actorId,
          action: 'property.created',
          resourceType: 'property',
          resourceId: propertyId,
          timestamp: new Date().toISOString(),
          metadata: {
            code: tenantScopedCode,
          },
        });

        return {
          statusCode: 201,
          body: {
            id: propertyId,
            tenantId: input.tenantId,
            name: input.name.trim(),
            code: tenantScopedCode,
            status: 'active',
          },
          resourceId: propertyId,
        };
      },
    });

    return result.body;
  }

  async listProperties(
    tenantId: string
  ): Promise<Array<{ id: string; name: string; code: string; status: string; address: Record<string, unknown> }>> {
    const result = await this.db.query<{
      id: string;
      name: string;
      code: string;
      status: string;
      address: Record<string, unknown> | null;
    }>(
      `
        select id, name, code, status, address
        from properties
        where tenant_id = $1
        order by created_at desc
      `,
      [tenantId]
    );

    return result.rows.map((row) => ({
      ...row,
      address: row.address ?? {},
    }));
  }

  async updateProperty(input: UpdatePropertyInput): Promise<{ id: string }> {
    const result = await this.db.query<{ id: string }>(
      `
        update properties
        set
          name = coalesce($3, name),
          code = coalesce($4, code),
          status = coalesce($5, status),
          address = coalesce($6::jsonb, address),
          updated_at = now()
        where id = $1 and tenant_id = $2
        returning id
      `,
      [
        input.propertyId,
        input.tenantId,
        input.name?.trim() ?? null,
        input.code?.trim().toUpperCase() ?? null,
        input.status ?? null,
        input.address ? JSON.stringify(input.address) : null,
      ]
    );

    if (result.rowCount === 0) {
      throw notFound('Property was not found.');
    }

    await this.auditRepository.record({
      tenantId: input.tenantId,
      actorId: input.actor.actorId,
      action: 'property.updated',
      resourceType: 'property',
      resourceId: input.propertyId,
      timestamp: new Date().toISOString(),
      metadata: {},
    });

    return result.rows[0];
  }

  async createUnit(
    input: CreateUnitInput
  ): Promise<{ id: string; tenantId: string; propertyId: string; code: string }> {
    const result = await this.idempotencyService.execute({
      scope: `tenant:${input.tenantId}:unit:create`,
      key: input.idempotencyKey,
      payload: {
        propertyId: input.propertyId,
        code: input.code,
      },
      action: async () => {
        const property = await this.db.query<{ id: string }>(
          'select id from properties where id = $1 and tenant_id = $2 limit 1',
          [input.propertyId, input.tenantId]
        );

        if (property.rowCount === 0) {
          throw notFound('Property was not found.');
        }

        const unitId = randomUUID();

        try {
          await this.db.query(
            `
              insert into units
                (id, tenant_id, property_id, code, building, floor, status, occupancy_status, metadata, created_at, updated_at)
              values
                ($1, $2, $3, $4, $5, $6, $7, $8, $9::jsonb, now(), now())
            `,
            [
              unitId,
              input.tenantId,
              input.propertyId,
              input.code.trim().toUpperCase(),
              input.building ?? null,
              input.floor ?? null,
              input.status ?? 'active',
              input.occupancyStatus ?? 'vacant',
              JSON.stringify(input.metadata ?? {}),
            ]
          );
        } catch (error) {
          throw conflict('A unit with this code already exists for the property.', error);
        }

        await this.auditRepository.record({
          tenantId: input.tenantId,
          actorId: input.actor.actorId,
          action: 'unit.created',
          resourceType: 'unit',
          resourceId: unitId,
          timestamp: new Date().toISOString(),
          metadata: {
            propertyId: input.propertyId,
          },
        });

        return {
          statusCode: 201,
          body: {
            id: unitId,
            tenantId: input.tenantId,
            propertyId: input.propertyId,
            code: input.code.trim().toUpperCase(),
          },
          resourceId: unitId,
        };
      },
    });

    return result.body;
  }

  async listUnits(
    tenantId: string,
    propertyId?: string
  ): Promise<
    Array<{
      id: string;
      propertyId: string;
      code: string;
      building?: string | null;
      floor?: string | null;
      status: string;
      occupancyStatus: string;
      metadata: Record<string, unknown>;
    }>
  > {
    const result = propertyId
      ? await this.db.query<{
          id: string;
          property_id: string;
          code: string;
          building: string | null;
          floor: string | null;
          status: string;
          occupancy_status: string;
          metadata: Record<string, unknown> | null;
        }>(
          `
            select id, property_id, code, building, floor, status, occupancy_status, metadata
            from units
            where tenant_id = $1 and property_id = $2
            order by created_at desc
          `,
          [tenantId, propertyId]
        )
      : await this.db.query<{
          id: string;
          property_id: string;
          code: string;
          building: string | null;
          floor: string | null;
          status: string;
          occupancy_status: string;
          metadata: Record<string, unknown> | null;
        }>(
          `
            select id, property_id, code, building, floor, status, occupancy_status, metadata
            from units
            where tenant_id = $1
            order by created_at desc
          `,
          [tenantId]
        );

    return result.rows.map((row) => ({
      id: row.id,
      propertyId: row.property_id,
      code: row.code,
      building: row.building,
      floor: row.floor,
      status: row.status,
      occupancyStatus: row.occupancy_status,
      metadata: row.metadata ?? {},
    }));
  }

  async updateUnit(input: UpdateUnitInput): Promise<{ id: string }> {
    const result = await this.db.query<{ id: string }>(
      `
        update units
        set
          code = coalesce($3, code),
          building = coalesce($4, building),
          floor = coalesce($5, floor),
          status = coalesce($6, status),
          occupancy_status = coalesce($7, occupancy_status),
          metadata = coalesce($8::jsonb, metadata),
          updated_at = now()
        where id = $1 and tenant_id = $2
        returning id
      `,
      [
        input.unitId,
        input.tenantId,
        input.code?.trim().toUpperCase() ?? null,
        input.building ?? null,
        input.floor ?? null,
        input.status ?? null,
        input.occupancyStatus ?? null,
        input.metadata ? JSON.stringify(input.metadata) : null,
      ]
    );

    if (result.rowCount === 0) {
      throw notFound('Unit was not found.');
    }

    await this.auditRepository.record({
      tenantId: input.tenantId,
      actorId: input.actor.actorId,
      action: 'unit.updated',
      resourceType: 'unit',
      resourceId: input.unitId,
      timestamp: new Date().toISOString(),
      metadata: {},
    });

    return result.rows[0];
  }
}
