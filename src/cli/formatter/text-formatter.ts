import pc from 'picocolors';
import type { ValidationResult } from '../../types.js';

const CATEGORY_COLOR: Record<string, (s: string) => string> = {
  TABLE:   pc.red,
  COLUMN:  pc.red,
  TYPE:    pc.yellow,
  NULL:    pc.yellow,
  DEFAULT: pc.cyan,
  FK:      pc.red,
  UNIQUE:  pc.magenta,
  INDEX:   pc.blue,
};

export function formatText(result: ValidationResult, useColor: boolean): string {
  if (!useColor) pc.isColorSupported; // access to avoid tree-shake, but we wrap manually
  const color = (fn: (s: string) => string, s: string) => useColor ? fn(s) : s;

  const lines: string[] = [];

  if (result.ok) {
    lines.push(
      color(pc.green, `✅ All ${result.modelCount} models validated`) +
      ` — columns, types, nullability, defaults, ${result.relationCount} FKs` +
      `. Completed in ${result.durationMs}ms.`
    );
    return lines.join('\n');
  }

  lines.push('');
  lines.push(color(pc.red, `❌ Prisma schema mismatches (${result.issues.length}):`));
  lines.push('');

  for (const issue of result.issues) {
    const tag = color(CATEGORY_COLOR[issue.category] ?? pc.white, `[${issue.category}]`);
    const loc = issue.column
      ? `"${issue.schema}"."${issue.table}"."${issue.column}"`
      : `"${issue.schema}"."${issue.table}"`;

    lines.push(`  ${tag.padEnd(useColor ? 18 : 9)}  ${loc}`);
    lines.push(`    ${issue.message}`);
    if (issue.prismaValue || issue.dbValue) {
      if (issue.prismaValue) lines.push(`    ${color(pc.dim, 'Prisma:')} ${issue.prismaValue}`);
      if (issue.dbValue)     lines.push(`    ${color(pc.dim, 'DB:')}     ${issue.dbValue}`);
    }
    if (issue.suggestion) {
      lines.push(`    ${color(pc.dim, '→')} ${issue.suggestion}`);
    }
    lines.push('');
  }

  lines.push(color(pc.dim, 'Check @@map / @map annotations, @relation definitions, and constraint declarations.'));
  lines.push('');

  return lines.join('\n');
}
