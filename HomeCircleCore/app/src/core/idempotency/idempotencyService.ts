import { createHash } from 'crypto';
import type { Queryable } from '../persistence/database';
import { conflict } from '../errors/appError';

interface StoredIdempotencyRecord {
  request_hash: string;
  status_code: number;
  response_body: unknown;
}

export interface IdempotentResult<T> {
  statusCode: number;
  body: T;
  resourceId?: string;
}

export class IdempotencyService {
  private readonly db: Queryable;

  private readonly ttlHours: number;

  constructor(db: Queryable, ttlHours: number) {
    this.db = db;
    this.ttlHours = ttlHours;
  }

  async execute<T>(input: {
    scope: string;
    key?: string;
    payload: unknown;
    action: () => Promise<IdempotentResult<T>>;
  }): Promise<IdempotentResult<T>> {
    if (!input.key) {
      return input.action();
    }

    const requestHash = this.hash(input.payload);
    const existing = await this.db.query<StoredIdempotencyRecord>(
      `
        select request_hash, status_code, response_body
        from idempotency_records
        where scope = $1 and key = $2 and expires_at > now()
        limit 1
      `,
      [input.scope, input.key]
    );

    if (existing.rowCount > 0) {
      const record = existing.rows[0];
      if (record.request_hash !== requestHash) {
        throw conflict('The idempotency key has already been used with a different payload.');
      }

      return {
        statusCode: record.status_code,
        body: record.response_body as T,
      };
    }

    const result = await input.action();
    await this.db.query(
      `
        insert into idempotency_records
          (scope, key, request_hash, status_code, response_body, resource_id, created_at, expires_at)
        values
          ($1, $2, $3, $4, $5::jsonb, $6, now(), now() + ($7 || ' hours')::interval)
      `,
      [
        input.scope,
        input.key,
        requestHash,
        result.statusCode,
        JSON.stringify(result.body),
        result.resourceId ?? null,
        String(this.ttlHours),
      ]
    );

    return result;
  }

  hash(payload: unknown): string {
    return createHash('sha256').update(JSON.stringify(payload)).digest('hex');
  }
}
