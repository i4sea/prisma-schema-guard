/**
 * Fetches column metadata for the given (schema, table) pairs.
 * Parameters: interleaved [schema1, table1, schema2, table2, ...]
 * Placeholders generated dynamically by the caller.
 */
export const COLUMNS_QUERY = (placeholders: string) =>
  `SELECT table_schema, table_name, column_name, data_type, is_nullable, column_default
   FROM information_schema.columns
   WHERE (table_schema, table_name) IN (${placeholders})`;

/**
 * Fetches FK constraint rows for the given source table names.
 * Returns one row per column pair (from_col, to_col).
 */
export const FK_QUERY = (placeholders: string) =>
  `SELECT src_ns.nspname AS from_schema, src_tbl.relname AS from_table, src_col.attname AS from_col,
          dst_ns.nspname AS to_schema,   dst_tbl.relname AS to_table,   dst_col.attname AS to_col
   FROM pg_constraint con
   JOIN pg_class src_tbl ON src_tbl.oid = con.conrelid
   JOIN pg_namespace src_ns ON src_ns.oid = src_tbl.relnamespace
   JOIN pg_class dst_tbl ON dst_tbl.oid = con.confrelid
   JOIN pg_namespace dst_ns ON dst_ns.oid = dst_tbl.relnamespace
   JOIN LATERAL unnest(con.conkey, con.confkey) AS cols(src_attnum, dst_attnum) ON true
   JOIN pg_attribute src_col ON src_col.attrelid = con.conrelid  AND src_col.attnum = cols.src_attnum
   JOIN pg_attribute dst_col ON dst_col.attrelid = con.confrelid AND dst_col.attnum = cols.dst_attnum
   WHERE con.contype = 'f' AND src_tbl.relname IN (${placeholders})`;

/**
 * Fetches indexes (unique and non-unique) for the given table names.
 * Returns columns in their declared order via WITH ORDINALITY.
 */
export const INDEX_QUERY = (placeholders: string) =>
  `SELECT t.relname AS table_name, ix.indisunique AS is_unique,
          (SELECT array_agg(a2.attname ORDER BY u.pos)
           FROM unnest(ix.indkey) WITH ORDINALITY AS u(attnum, pos)
           JOIN pg_attribute a2 ON a2.attrelid = t.oid AND a2.attnum = u.attnum
           WHERE u.attnum > 0) AS columns
   FROM pg_class t
   JOIN pg_namespace n ON n.oid = t.relnamespace
   JOIN pg_index ix ON ix.indrelid = t.oid
   JOIN pg_class i ON i.oid = ix.indexrelid
   WHERE t.relname IN (${placeholders}) AND NOT ix.indisprimary`;
