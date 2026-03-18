import type { ParsedModel } from '../../parser/schema-parser.js';
import type { DbIndexRow } from '../../inspector/db-inspector.interface.js';
import type { ValidationIssue } from '../../types.js';

export function checkIndexes(models: ParsedModel[], indexRows: DbIndexRow[]): ValidationIssue[] {
  const issues: ValidationIssue[] = [];

  const dbIndexes: Record<string, Set<string>> = {};
  for (const r of indexRows) {
    if (!r.columns.length) continue;
    if (!dbIndexes[r.table_name]) dbIndexes[r.table_name] = new Set();
    dbIndexes[r.table_name].add(r.columns.join(','));
  }

  for (const model of models) {
    for (const cols of model.indexes) {
      const key = cols.join(',');
      if (!dbIndexes[model.table]?.has(key)) {
        issues.push({
          category: 'INDEX',
          schema: model.dbSchema,
          table: model.table,
          message: `Index missing on "${model.dbSchema}"."${model.table}" (${cols.join(', ')})`,
          suggestion: `The @@index([${cols.join(', ')}]) is declared in Prisma but not found in the DB. Run a migration or create the index manually.`,
        });
      }
    }
  }
  return issues;
}
