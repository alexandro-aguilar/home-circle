import { randomUUID } from 'crypto';
import type { AuditEvent } from '../domain/types';
import type { Queryable } from '../persistence/database';

export class AuditRepository {
  private readonly db: Queryable;

  constructor(db: Queryable) {
    this.db = db;
  }

  async record(event: AuditEvent): Promise<void> {
    await this.db.query(
      `
        insert into audit_events
          (id, tenant_id, actor_user_id, action, resource_type, resource_id, metadata, created_at)
        values
          ($1, $2, $3, $4, $5, $6, $7::jsonb, $8)
      `,
      [
        randomUUID(),
        event.tenantId ?? null,
        event.actorId ?? null,
        event.action,
        event.resourceType,
        event.resourceId,
        JSON.stringify(event.metadata),
        event.timestamp,
      ]
    );
  }
}
