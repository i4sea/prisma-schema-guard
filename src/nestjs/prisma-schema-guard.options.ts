import type { ValidationCategory } from '../types.js';

export interface PrismaSchemaGuardOptions {
  /** Path to .prisma file or directory. Auto-detected if omitted. */
  schemaPath?: string;
  /** DB connection URL. Falls back to DATABASE_URL. */
  databaseUrl?: string;
  /** Only check these categories. */
  only?: ValidationCategory[];
  /** Skip these categories. */
  skip?: ValidationCategory[];
  /**
   * Throw an error (blocking app startup) when mismatches are found.
   * Default: true in non-production, false in production.
   */
  failOnMismatch?: boolean;
  /**
   * Log a warning (non-blocking) when mismatches are found.
   * Default: true in production.
   */
  warnOnMismatch?: boolean;
}
