/* eslint-disable @typescript-eslint/no-explicit-any */
import { Inject, Logger, OnApplicationBootstrap } from '@nestjs/common';
import { validate } from '../validator/validator.js';
import type { PrismaSchemaGuardOptions } from './prisma-schema-guard.options.js';

export const PRISMA_SCHEMA_GUARD_OPTIONS = 'PRISMA_SCHEMA_GUARD_OPTIONS';

export class PrismaSchemaGuardService implements OnApplicationBootstrap {
  private readonly logger = new Logger(PrismaSchemaGuardService.name);

  constructor(
    @Inject(PRISMA_SCHEMA_GUARD_OPTIONS)
    private readonly options: PrismaSchemaGuardOptions
  ) {}

  async onApplicationBootstrap(): Promise<void> {
    const isProduction = process.env['NODE_ENV'] === 'production';
    const shouldFail = this.options.failOnMismatch ?? !isProduction;
    const shouldWarn = this.options.warnOnMismatch ?? isProduction;

    let result;
    try {
      result = await validate({
        schemaPath: this.options.schemaPath,
        databaseUrl: this.options.databaseUrl,
        only: this.options.only,
        skip: this.options.skip,
      });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      if (shouldFail) {
        throw new Error(`PrismaSchemaGuard: validation failed — ${msg}`);
      }
      this.logger.warn(`PrismaSchemaGuard: could not validate schema — ${msg}`);
      return;
    }

    if (result.ok) {
      this.logger.log(
        `Prisma schema matches the database ✓ ` +
        `(${result.modelCount} models, ${result.relationCount} FKs, ${result.durationMs}ms)`
      );
      return;
    }

    const summary = result.issues
      .map((i) => `  [${i.category}] ${i.table}${i.column ? `.${i.column}` : ''}: ${i.message}`)
      .join('\n');

    const message =
      `Prisma schema has ${result.issues.length} mismatch(es):\n${summary}\n` +
      `Run \`npx prisma-schema-guard\` for details.`;

    if (shouldFail) {
      throw new Error(`PrismaSchemaGuard: ${message}`);
    } else if (shouldWarn) {
      this.logger.warn(`PrismaSchemaGuard: ${message}`);
    }
  }
}
