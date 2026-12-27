import { IdempotencyService } from '../app/src/core/idempotency/idempotencyService';
import type { Queryable, QueryResult, QueryValue } from '../app/src/core/persistence/database';

interface StoredRecord {
  request_hash: string;
  status_code: number;
  response_body: unknown;
}

class FakeIdempotencyDb implements Queryable {
  private record?: StoredRecord;

  readonly drizzle = {} as Queryable['drizzle'];

  async query<Row>(sql: string, values: QueryValue[] = []): Promise<QueryResult<Row>> {
    if (sql.includes('select request_hash')) {
      return {
        rows: this.record ? ([this.record] as Row[]) : [],
        rowCount: this.record ? 1 : 0,
      };
    }

    if (sql.includes('insert into idempotency_records')) {
      this.record = {
        request_hash: values[2] as string,
        status_code: values[3] as number,
        response_body: JSON.parse(values[4] as string),
      };

      return {
        rows: [],
        rowCount: 1,
      };
    }

    throw new Error(`Unexpected SQL: ${sql}`);
  }
}

describe('IdempotencyService', () => {
  it('replays the stored result on the same idempotency key and payload', async () => {
    const service = new IdempotencyService(new FakeIdempotencyDb(), 24);
    const action = jest.fn().mockResolvedValue({
      statusCode: 201,
      body: { id: 'tenant-1' },
      resourceId: 'tenant-1',
    });

    await service.execute({
      scope: 'platform:create-tenant',
      key: 'request-1',
      payload: { tenant: 'alpha' },
      action,
    });
    const second = await service.execute({
      scope: 'platform:create-tenant',
      key: 'request-1',
      payload: { tenant: 'alpha' },
      action,
    });

    expect(second).toMatchObject({
      statusCode: 201,
      body: { id: 'tenant-1' },
    });
    expect(action).toHaveBeenCalledTimes(1);
  });
});
