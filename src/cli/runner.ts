import { validate } from '../validator/validator.js';
import { formatText } from './formatter/text-formatter.js';
import { formatJson } from './formatter/json-formatter.js';
import type { CliArgs } from './args.js';
import type { ValidationCategory } from '../types.js';
import { ALL_CATEGORIES } from '../types.js';

const HELP = `
prisma-schema-guard — Validate your Prisma schema against a live PostgreSQL database

Usage:
  prisma-schema-guard [options]

Options:
  --schema <path>   .prisma file or directory (default: auto-detected)
  --url <url>       DB connection URL (default: DATABASE_URL env var)
  --only <cats>     Only check: TABLE,COLUMN,TYPE,NULL,DEFAULT,FK,UNIQUE,INDEX
  --skip <cats>     Skip these categories
  --fail-on <cats>  Categories that cause exit code 1 (default: all checked)
  --json            Emit JSON output instead of colored text
  --quiet           Only show errors + summary
  --no-color        Disable ANSI colors
  -h, --help        Show this help
  -v, --version     Show version

Exit codes:
  0   No issues found (or all issues are in non-fail-on categories)
  1   One or more issues in fail-on categories
  2   Configuration / connection error
`;

export async function run(args: CliArgs): Promise<void> {
  if (args.help) {
    process.stdout.write(HELP + '\n');
    process.exit(0);
  }

  if (args.version) {
    const { createRequire } = await import('module');
    const require = createRequire(import.meta.url);
    // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
    const pkg = require('../../package.json');
    // eslint-disable-next-line @typescript-eslint/no-unsafe-member-access
    process.stdout.write(String(pkg.version) + '\n');
    process.exit(0);
  }

  const useColor = args.color && process.stdout.isTTY !== false && !process.env['NO_COLOR'];

  let result;
  try {
    result = await validate({
      schemaPath: args.schema,
      databaseUrl: args.url,
      only: args.only,
      skip: args.skip,
    });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    const isConnRefused = err instanceof Error && 'code' in err && err.code === 'ECONNREFUSED';
    const hint = isConnRefused
      ? '\nCould not connect to database. Is the database running?'
      : '';
    if (args.json) {
      process.stderr.write(JSON.stringify({ error: msg + hint }) + '\n');
    } else {
      process.stderr.write(`\nError: ${msg}${hint}\n`);
    }
    process.exit(2);
  }

  if (args.json) {
    process.stdout.write(formatJson(result) + '\n');
  } else if (!args.quiet || !result.ok) {
    process.stdout.write(formatText(result, useColor) + '\n');
  }

  // Determine exit code based on --fail-on
  if (!result.ok) {
    const failOn: Set<ValidationCategory> = args.failOn
      ? new Set(args.failOn)
      : new Set(ALL_CATEGORIES);

    const hasFailure = result.issues.some((i) => failOn.has(i.category));
    if (hasFailure) process.exit(1);
  }
}
