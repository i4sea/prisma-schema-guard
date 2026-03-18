import { existsSync, readFileSync } from 'fs';
import { join, resolve } from 'path';

/**
 * Auto-detects the Prisma schema path from the current working directory.
 *
 * Resolution order:
 *   1. prisma.config.ts — static string extraction for `schema:` property
 *   2. ./prisma/schema/ — directory (prismaSchemaFolder)
 *   3. ./prisma/schema.prisma — single file
 *
 * Returns an absolute path to a .prisma file or directory.
 * Throws if none of the candidates are found.
 */
export function autoLocateSchema(cwd = process.cwd()): string {
  // 1. Check prisma.config.ts for a schema: value
  const configPath = join(cwd, 'prisma.config.ts');
  if (existsSync(configPath)) {
    const content = readFileSync(configPath, 'utf-8');
    const m = content.match(/schema\s*:\s*['"]([^'"]+)['"]/);
    if (m) {
      const p = resolve(cwd, m[1]);
      if (existsSync(p)) return p;
    }
  }

  // 2. prismaSchemaFolder directory
  const schemaDir = join(cwd, 'prisma', 'schema');
  if (existsSync(schemaDir)) return schemaDir;

  // 3. Single schema file
  const schemaFile = join(cwd, 'prisma', 'schema.prisma');
  if (existsSync(schemaFile)) return schemaFile;

  throw new Error(
    'Could not auto-detect Prisma schema. ' +
    'Pass --schema <path> or ensure ./prisma/schema.prisma or ./prisma/schema/ exists.'
  );
}
