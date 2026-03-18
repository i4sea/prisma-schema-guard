export interface DbColumnInfo {
  type: string;
  nullable: boolean;
  default: string | null;
}

export interface DbFkRow {
  from_schema: string;
  from_table: string;
  from_col: string;
  to_schema: string;
  to_table: string;
  to_col: string;
}

export interface DbIndexRow {
  table_name: string;
  is_unique: boolean;
  /** Ordered array of column names */
  columns: string[];
}

/** Map of tableName → { columnName → DbColumnInfo } */
export type DbColumns = Record<string, Record<string, DbColumnInfo>>;

export interface DbInspector {
  getColumns(tableSchemas: Array<[schema: string, table: string]>): Promise<DbColumns>;
  getForeignKeys(fromTables: string[]): Promise<DbFkRow[]>;
  getIndexes(tableNames: string[]): Promise<DbIndexRow[]>;
  close(): Promise<void>;
}
