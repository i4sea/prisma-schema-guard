/**
 * Extracts the @default(...) value from a field annotation string,
 * handling nested parentheses (e.g. autoincrement(), dbgenerated("nextval(...)")).
 */
export function extractDefault(str: string): string | null {
  const idx = str.indexOf('@default(');
  if (idx === -1) return null;
  let depth = 0;
  let i = idx + 9;
  const chars: string[] = [];
  while (i < str.length) {
    if (str[i] === '(') depth++;
    else if (str[i] === ')') {
      if (depth === 0) break;
      depth--;
    }
    chars.push(str[i++]);
  }
  return chars.join('').trim() || null;
}

/**
 * Returns true if the Prisma @default value is consistent with the DB column_default.
 * Returns true (skip) when Prisma has no default or when the default is DB-managed.
 */
export function defaultMatches(prisma: string | null, db: string | null): boolean {
  if (prisma === null) return true;              // no Prisma default → skip
  if (prisma === 'dbgenerated()') return true;   // DB-managed default — skip validation
  if (db === null) return false;                 // Prisma has default but DB doesn't
  if (prisma === 'autoincrement()') return db.startsWith('nextval(');
  if (prisma === 'now()') return db.includes('now()') || db.toLowerCase().includes('current_timestamp');
  if (prisma === 'cuid()' || prisma === 'uuid()') return true; // app-level, no DB default
  if (prisma === 'true') return db === 'true';
  if (prisma === 'false') return db === 'false';
  if (/^\d+(\.\d+)?$/.test(prisma)) return db.startsWith(prisma);
  return true; // unknown pattern — skip
}
