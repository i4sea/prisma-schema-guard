import type { ParsedModel } from '../../parser/schema-parser.js';
import type { DbIndexRow } from '../../inspector/db-inspector.interface.js';
import type { ValidationIssue } from '../../types.js';

export function checkUniques(models: ParsedModel[], indexRows: DbIndexRow[]): ValidationIssue[] {
  const issues: ValidationIssue[] = [];

  const dbUniques: Record<string, Set<string>> = {};
  for (const r of indexRows) {
    if (!r.is_unique || !r.columns.length) continue;
    if (!dbUniques[r.table_name]) dbUniques[r.table_name] = new Set();
    dbUniques[r.table_name].add(r.columns.join(','));
  }

  for (const model of models) {
    for (const cols of model.uniques) {
      const key = cols.join(',');
      if (!dbUniques[model.table]?.has(key)) {
        issues.push({
          category: 'UNIQUE',
          schema: model.dbSchema,
          table: model.table,
          message: `Unique constraint missing on "${model.dbSchema}"."${model.table}" (${cols.join(', ')})`,
          suggestion: `The unique constraint for (${cols.join(', ')}) is declared in Prisma but not found in the DB. Run a migration or add the constraint manually.`,
        });
      }
    }
  }
  return issues;
}
