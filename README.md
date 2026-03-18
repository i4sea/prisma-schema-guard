# prisma-schema-guard

[![npm](https://img.shields.io/npm/v/prisma-schema-guard)](https://npmjs.com/package/prisma-schema-guard)
[![CI](https://github.com/i4sea/prisma-schema-guard/actions/workflows/ci.yml/badge.svg)](https://github.com/i4sea/prisma-schema-guard/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

Validate your **Prisma schema against a live PostgreSQL database** at runtime.

Catches 8 categories of schema drift that `prisma migrate status` cannot detect — because it only looks at migration history, not the actual database catalog.

## Why

Teams working with legacy databases, shared databases, or multiple ORMs often end up with a Prisma schema that diverges from reality. Prisma's own tooling only validates *migration history*, not the *actual DB catalog*. This tool connects to the live database and checks:

| Category  | What it catches |
|-----------|----------------|
| `TABLE`   | Table declared in Prisma but missing in DB |
| `COLUMN`  | Column declared in Prisma but missing in DB |
| `TYPE`    | Prisma type incompatible with DB column type |
| `NULL`    | Nullability mismatch (`?` vs `NOT NULL`) |
| `DEFAULT` | `@default(...)` declared in Prisma but not in DB |
| `FK`      | `@relation` declared but FK constraint missing in DB |
| `UNIQUE`  | `@@unique` declared but unique constraint missing |
| `INDEX`   | `@@index` declared but index missing |

## Installation

```bash
npm install --save-dev prisma-schema-guard
# peer dependency
npm install pg
```

## Quick Start

```bash
# Auto-detects schema from ./prisma/schema.prisma or ./prisma/schema/
DATABASE_URL=postgresql://user:pass@localhost/mydb npx prisma-schema-guard
```

Or with explicit options:

```bash
npx prisma-schema-guard \
  --schema ./prisma/schema \
  --url postgresql://user:pass@localhost/mydb \
  --skip DEFAULT,INDEX
```

## CLI Options

```
--schema <path>   .prisma file or directory (default: auto-detected)
--url <url>       DB connection URL (default: DATABASE_URL env var)
--only <cats>     Only check: TABLE,COLUMN,TYPE,NULL,DEFAULT,FK,UNIQUE,INDEX
--skip <cats>     Skip these categories
--fail-on <cats>  Categories that cause exit code 1 (default: all checked)
--json            Emit JSON output instead of colored text
--quiet           Only show errors + summary
--no-color        Disable ANSI colors
-h, --help        Show help
-v, --version     Show version
```

**Exit codes:** `0` = clean · `1` = mismatches · `2` = config/connection error

## Programmatic API

```typescript
import { validate } from 'prisma-schema-guard';

const result = await validate({
  schemaPath: './prisma/schema',
  databaseUrl: process.env.DATABASE_URL,
  skip: ['DEFAULT', 'INDEX'],
});

if (!result.ok) {
  console.error(`${result.issues.length} schema mismatches found`);
  for (const issue of result.issues) {
    console.error(`[${issue.category}] ${issue.table}: ${issue.message}`);
    if (issue.suggestion) console.error(`  → ${issue.suggestion}`);
  }
  process.exit(1);
}
```

## NestJS Integration

Replaces the manual `execSync` pattern with an in-process, typed module that runs on application bootstrap:

```typescript
import { PrismaSchemaGuardModule } from 'prisma-schema-guard/nestjs';

@Module({
  imports: [
    PrismaSchemaGuardModule.forRoot({
      skip: ['DEFAULT'],
      failOnMismatch: process.env.NODE_ENV !== 'production',
      warnOnMismatch: process.env.NODE_ENV === 'production',
    }),
  ],
})
export class AppModule {}
```

**Options:**

| Option | Type | Default | Description |
|--------|------|---------|-------------|
| `schemaPath` | `string` | auto-detected | Path to `.prisma` file or directory |
| `databaseUrl` | `string` | `DATABASE_URL` | PostgreSQL connection string |
| `only` | `ValidationCategory[]` | all | Only run these checks |
| `skip` | `ValidationCategory[]` | none | Skip these checks |
| `failOnMismatch` | `boolean` | `true` in dev | Throw and block startup on mismatch |
| `warnOnMismatch` | `boolean` | `true` in prod | Log warning (non-blocking) on mismatch |

## Multi-Schema Support

Works with both single-file and `prismaSchemaFolder` layouts:

```
prisma/schema.prisma        ← auto-detected
prisma/schema/              ← auto-detected (all .prisma files)
  users.prisma
  posts.prisma
```

## TypeScript Types

```typescript
type ValidationCategory = 'TABLE' | 'COLUMN' | 'TYPE' | 'NULL' | 'DEFAULT' | 'FK' | 'UNIQUE' | 'INDEX';

interface ValidationIssue {
  category: ValidationCategory;
  schema: string;
  table: string;
  column?: string;
  message: string;
  suggestion?: string;
  prismaValue?: string;
  dbValue?: string;
}

interface ValidationResult {
  ok: boolean;
  modelCount: number;
  relationCount: number;
  issues: ValidationIssue[];
  durationMs: number;
  summary: Record<ValidationCategory, number>;
}
```

## CI Usage

```yaml
- name: Validate Prisma schema
  run: npx prisma-schema-guard --fail-on TABLE,FK,COLUMN
  env:
    DATABASE_URL: ${{ secrets.DATABASE_URL }}
```

## Requirements

- Node.js ≥ 18
- PostgreSQL (peer dependency: `pg >= 8`)
- Prisma 4+ schemas (single file or `prismaSchemaFolder`)

## License

MIT — [i4sea](https://github.com/i4sea)
