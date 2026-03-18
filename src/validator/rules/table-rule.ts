import type { ParsedModel } from '../../parser/schema-parser.js';
import type { DbColumns } from '../../inspector/db-inspector.interface.js';
import type { ValidationIssue } from '../../types.js';

export function checkTables(models: ParsedModel[], dbCols: DbColumns): ValidationIssue[] {
  const issues: ValidationIssue[] = [];
  for (const model of models) {
    if (!dbCols[model.table]) {
      issues.push({
        category: 'TABLE',
        schema: model.dbSchema,
        table: model.table,
        message: `Table "${model.dbSchema}"."${model.table}" not found in database`,
        suggestion: `Check @@map("${model.table}") or run a migration to create the table`,
      });
    }
  }
  return issues;
}
