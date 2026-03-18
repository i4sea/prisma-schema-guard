/** Prisma scalar → compatible information_schema data_type values */
export const PRISMA_TYPE_COMPAT: Record<string, string[]> = {
  Int:      ['integer', 'smallint'],
  BigInt:   ['bigint'],
  String:   ['text', 'character varying', 'character', 'uuid', 'citext', 'name', 'xml', 'bit varying', 'inet', 'cidr', 'macaddr', 'tsvector'],
  Boolean:  ['boolean'],
  Float:    ['double precision', 'real'],
  Decimal:  ['numeric', 'money'],
  DateTime: ['timestamp without time zone', 'timestamp with time zone', 'date', 'time without time zone', 'time with time zone', 'interval'],
  Json:     ['json', 'jsonb'],
  Bytes:    ['bytea'],
};

/** @db.X annotation → exact information_schema data_type (precise override) */
export const DB_HINT_TO_PG: Record<string, string> = {
  VarChar: 'character varying', Char: 'character', Text: 'text',
  Uuid: 'uuid', Xml: 'xml', Citext: 'citext',
  Json: 'json', JsonB: 'jsonb',
  Timestamp: 'timestamp without time zone', Timestamptz: 'timestamp with time zone',
  Date: 'date', Time: 'time without time zone', Timetz: 'time with time zone',
  SmallInt: 'smallint', Integer: 'integer', BigInt: 'bigint',
  Real: 'real', DoublePrecision: 'double precision',
  Decimal: 'numeric', Money: 'money', Bytea: 'bytea',
  Inet: 'inet', Cidr: 'cidr', MacAddr: 'macaddr', Boolean: 'boolean',
};

export const PRISMA_SCALARS = new Set([
  'Int', 'BigInt', 'String', 'Boolean', 'Float', 'Decimal', 'DateTime', 'Json', 'Bytes',
]);
