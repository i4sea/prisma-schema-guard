import type { ParsedModel } from '../../parser/schema-parser.js';
import type { DbColumns } from '../../inspector/db-inspector.interface.js';
import type { ValidationIssue } from '../../types.js';
import { PRISMA_TYPE_COMPAT } from '../../parser/type-maps.js';

export function checkTypes(models: ParsedModel[], dbCols: DbColumns): ValidationIssue[] {
  const issues: ValidationIssue[] = [];
  for (const model of models) {
    const tableDb = dbCols[model.table];
    if (!tableDb) continue;

    for (const field of Object.values(model.fields)) {
      const col = tableDb[field.dbColumn];
      if (!col) continue; // COLUMN rule already reported this

      if (field.dbTypeHint) {
        if (col.type !== field.dbTypeHint) {
          issues.push({
            category: 'TYPE',
            schema: model.dbSchema,
            table: model.table,
            column: field.dbColumn,
            message: `Type mismatch on "${model.dbSchema}"."${model.table}"."${field.dbColumn}"`,
            prismaValue: field.dbTypeHint,
            dbValue: col.type,
            suggestion: `DB has type "${col.type}" but @db annotation expects "${field.dbTypeHint}". Update the @db annotation or the column type.`,
          });
        }
      } else {
        const compatTypes = PRISMA_TYPE_COMPAT[field.prismaType] ?? [];
        if (!compatTypes.includes(col.type)) {
          issues.push({
            category: 'TYPE',
            schema: model.dbSchema,
            table: model.table,
            column: field.dbColumn,
            message: `Type mismatch on "${model.dbSchema}"."${model.table}"."${field.dbColumn}"`,
            prismaValue: field.prismaType,
            dbValue: col.type,
            suggestion: `Prisma type "${field.prismaType}" is incompatible with DB type "${col.type}". Add a @db.* annotation or change the Prisma type.`,
          });
        }
      }
    }
  }
  return issues;
}
