import type { ParsedModel } from '../../parser/schema-parser.js';
import type { DbColumns } from '../../inspector/db-inspector.interface.js';
import type { ValidationIssue } from '../../types.js';

export function checkNullability(models: ParsedModel[], dbCols: DbColumns): ValidationIssue[] {
  const issues: ValidationIssue[] = [];
  for (const model of models) {
    const tableDb = dbCols[model.table];
    if (!tableDb) continue;

    for (const field of Object.values(model.fields)) {
      const col = tableDb[field.dbColumn];
      if (!col) continue;

      if (field.nullable !== col.nullable) {
        const prismaNull = field.nullable ? 'nullable (?)' : 'NOT NULL';
        const dbNull = col.nullable ? 'nullable' : 'NOT NULL';
        issues.push({
          category: 'NULL',
          schema: model.dbSchema,
          table: model.table,
          column: field.dbColumn,
          message: `Nullability mismatch on "${model.dbSchema}"."${model.table}"."${field.dbColumn}"`,
          prismaValue: prismaNull,
          dbValue: dbNull,
          suggestion: field.nullable
            ? `Remove "?" from field "${field.fieldName}" in the Prisma schema (DB column is NOT NULL)`
            : `Add "?" to field "${field.fieldName}" in the Prisma schema (DB column is nullable)`,
        });
      }
    }
  }
  return issues;
}
