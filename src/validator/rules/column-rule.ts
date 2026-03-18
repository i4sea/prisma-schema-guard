import type { ParsedModel } from '../../parser/schema-parser.js';
import type { DbColumns } from '../../inspector/db-inspector.interface.js';
import type { ValidationIssue } from '../../types.js';

export function checkColumns(models: ParsedModel[], dbCols: DbColumns): ValidationIssue[] {
  const issues: ValidationIssue[] = [];
  for (const model of models) {
    const tableDb = dbCols[model.table];
    if (!tableDb) continue; // TABLE rule already reported this

    for (const field of Object.values(model.fields)) {
      if (!tableDb[field.dbColumn]) {
        issues.push({
          category: 'COLUMN',
          schema: model.dbSchema,
          table: model.table,
          column: field.dbColumn,
          message: `Column "${model.dbSchema}"."${model.table}"."${field.dbColumn}" not found in database`,
          suggestion: `Check @map("${field.dbColumn}") on field "${field.fieldName}"`,
        });
      }
    }
  }
  return issues;
}
