import type { ParsedModel } from '../../parser/schema-parser.js';
import type { DbColumns } from '../../inspector/db-inspector.interface.js';
import type { ValidationIssue } from '../../types.js';
import { defaultMatches } from '../../parser/default-matcher.js';

export function checkDefaults(models: ParsedModel[], dbCols: DbColumns): ValidationIssue[] {
  const issues: ValidationIssue[] = [];
  for (const model of models) {
    const tableDb = dbCols[model.table];
    if (!tableDb) continue;

    for (const field of Object.values(model.fields)) {
      const col = tableDb[field.dbColumn];
      if (!col) continue;

      if (!defaultMatches(field.defaultValue, col.default)) {
        issues.push({
          category: 'DEFAULT',
          schema: model.dbSchema,
          table: model.table,
          column: field.dbColumn,
          message: `Default mismatch on "${model.dbSchema}"."${model.table}"."${field.dbColumn}"`,
          prismaValue: field.defaultValue ?? '(none)',
          dbValue: col.default ?? '(none)',
          suggestion: `Prisma declares @default(${field.defaultValue}) but DB has no matching default. Use @default(dbgenerated()) if the DB manages the default.`,
        });
      }
    }
  }
  return issues;
}
