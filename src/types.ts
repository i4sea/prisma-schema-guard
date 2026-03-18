export type ValidationCategory =
  | 'TABLE'
  | 'COLUMN'
  | 'TYPE'
  | 'NULL'
  | 'DEFAULT'
  | 'FK'
  | 'UNIQUE'
  | 'INDEX';

export const ALL_CATEGORIES: ValidationCategory[] = [
  'TABLE', 'COLUMN', 'TYPE', 'NULL', 'DEFAULT', 'FK', 'UNIQUE', 'INDEX',
];

export interface ValidationIssue {
  category: ValidationCategory;
  /** PostgreSQL schema name, e.g. "public" */
  schema: string;
  table: string;
  /** undefined for TABLE-level issues */
  column?: string;
  message: string;
  /** Actionable fix hint */
  suggestion?: string;
  /** What Prisma declares */
  prismaValue?: string;
  /** What the DB actually has */
  dbValue?: string;
}

export interface ValidationResult {
  ok: boolean;
  modelCount: number;
  relationCount: number;
  issues: ValidationIssue[];
  durationMs: number;
  summary: Record<ValidationCategory, number>;
}

export interface ValidateOptions {
  /** Path to a .prisma file or directory containing .prisma files. Auto-detected if omitted. */
  schemaPath?: string;
  /** PostgreSQL connection string. Falls back to DATABASE_URL env var. */
  databaseUrl?: string;
  /** Only run these categories. Defaults to all. */
  only?: ValidationCategory[];
  /** Skip these categories. */
  skip?: ValidationCategory[];
  /** AbortSignal for cancellation / timeout. */
  signal?: AbortSignal;
}
