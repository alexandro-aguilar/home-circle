import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import type { DatabaseSchema } from '../infrastructure/database/schema';

export type QueryValue = string | number | boolean | null | Date | Record<string, unknown> | unknown[];
export type DrizzleDatabase = NodePgDatabase<DatabaseSchema>;

export interface QueryResult<Row> {
  rows: Row[];
  rowCount: number;
}

export interface Queryable {
  drizzle: DrizzleDatabase;
  query<Row>(sql: string, values?: QueryValue[]): Promise<QueryResult<Row>>;
}

export interface Database extends Queryable {
  withTransaction<T>(callback: (db: Queryable) => Promise<T>): Promise<T>;
  close(): Promise<void>;
}
