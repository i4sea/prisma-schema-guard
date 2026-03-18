import type { ParsedRelation } from '../../parser/schema-parser.js';
import type { DbFkRow } from '../../inspector/db-inspector.interface.js';
import type { ValidationIssue } from '../../types.js';

export function checkForeignKeys(relations: ParsedRelation[], fkRows: DbFkRow[]): ValidationIssue[] {
  const issues: ValidationIssue[] = [];
  const existingFks = new Set(
    fkRows.map((r) => `${r.from_table}.${r.from_col}→${r.to_table}.${r.to_col}`)
  );

  for (const rel of relations) {
    for (let i = 0; i < rel.fromCols.length; i++) {
      const key = `${rel.fromTable}.${rel.fromCols[i]}→${rel.toTable}.${rel.toCols[i]}`;
      if (!existingFks.has(key)) {
        issues.push({
          category: 'FK',
          schema: rel.fromSchema,
          table: rel.fromTable,
          column: rel.fromCols[i],
          message: `FK constraint missing: "${rel.fromSchema}"."${rel.fromTable}"."${rel.fromCols[i]}" → "${rel.toSchema}"."${rel.toTable}"."${rel.toCols[i]}"`,
          suggestion: `Check @relation(fields: [${rel.fromCols.join(', ')}], references: [${rel.toCols.join(', ')}]). The FK constraint may not exist in the DB.`,
        });
      }
    }
  }
  return issues;
}
