import { Client } from 'pg';
import type { DbInspector, DbColumns, DbFkRow, DbIndexRow } from '../db-inspector.interface.js';
import { COLUMNS_QUERY, FK_QUERY, INDEX_QUERY } from './queries.js';

/** Normalise pg array_agg result: either a JS array or a PostgreSQL literal "{a,b}" */
function toCols(val: unknown): string[] {
  if (!val) return [];
  if (Array.isArray(val)) return val as string[];
  return String(val).replace(/^\{|\}$/g, '').split(',').filter(Boolean);
}

export class PostgresInspector implements DbInspector {
  private readonly client: Client;

  constructor(connectionString: string) {
    this.client = new Client({ connectionString });
  }

  async connect(): Promise<void> {
    await this.client.connect();
  }

  async getColumns(tableSchemas: Array<[schema: string, table: string]>): Promise<DbColumns> {
    if (!tableSchemas.length) return {};

    const placeholders = tableSchemas
      .map((_, i) => `($${i * 2 + 1}, $${i * 2 + 2})`)
      .join(', ');

    const { rows } = await this.client.query<{
      table_schema: string;
      table_name: string;
      column_name: string;
      data_type: string;
      is_nullable: string;
      column_default: string | null;
    }>(COLUMNS_QUERY(placeholders), tableSchemas.flat());

    const result: DbColumns = {};
    for (const r of rows) {
      if (!result[r.table_name]) result[r.table_name] = {};
      result[r.table_name][r.column_name] = {
        type: r.data_type,
        nullable: r.is_nullable === 'YES',
        default: r.column_default,
      };
    }
    return result;
  }

  async getForeignKeys(fromTables: string[]): Promise<DbFkRow[]> {
    if (!fromTables.length) return [];
    const placeholders = fromTables.map((_, i) => `$${i + 1}`).join(', ');
    const { rows } = await this.client.query<DbFkRow>(FK_QUERY(placeholders), fromTables);
    return rows;
  }

  async getIndexes(tableNames: string[]): Promise<DbIndexRow[]> {
    if (!tableNames.length) return [];
    const placeholders = tableNames.map((_, i) => `$${i + 1}`).join(', ');
    const { rows } = await this.client.query<{ table_name: string; is_unique: boolean; columns: unknown }>(
      INDEX_QUERY(placeholders),
      tableNames
    );
    return rows.map((r) => ({
      table_name: r.table_name,
      is_unique: r.is_unique,
      columns: toCols(r.columns),
    }));
  }

  async close(): Promise<void> {
    await this.client.end();
  }
}
