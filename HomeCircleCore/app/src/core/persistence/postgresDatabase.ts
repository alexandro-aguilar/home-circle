import { Pool, type PoolClient, type QueryResult as PgQueryResult } from 'pg';
import { drizzle } from 'drizzle-orm/node-postgres';
import { databaseSchema } from '../infrastructure/database/schema';
import type { Database, DrizzleDatabase, Queryable, QueryResult, QueryValue } from './database';

class PostgresQueryable implements Queryable {
  private readonly client: Pool | PoolClient;

  readonly drizzle: DrizzleDatabase;

  constructor(client: Pool | PoolClient) {
    this.client = client;
    this.drizzle = drizzle(client, { schema: databaseSchema });
  }

  async query<Row>(sql: string, values: QueryValue[] = []): Promise<QueryResult<Row>> {
    const result: PgQueryResult<Row> = await this.client.query(sql, values);
    return {
      rows: result.rows,
      rowCount: result.rowCount ?? 0,
    };
  }
}

export class PostgresDatabase extends PostgresQueryable implements Database {
  private readonly pool: Pool;

  constructor(connectionString: string) {
    const pool = new Pool({
      connectionString,
    });
    super(pool);
    this.pool = pool;
  }

  async withTransaction<T>(callback: (db: Queryable) => Promise<T>): Promise<T> {
    const client = await this.pool.connect();
    const transactionalDb = new PostgresQueryable(client);

    try {
      await client.query('BEGIN');
      const result = await callback(transactionalDb);
      await client.query('COMMIT');
      return result;
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }

  async close(): Promise<void> {
    await this.pool.end();
  }
}
