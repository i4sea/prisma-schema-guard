import { readFileSync, readdirSync, statSync } from 'fs';
import { join } from 'path';
import { extractDefault } from './default-matcher.js';
import { DB_HINT_TO_PG, PRISMA_SCALARS } from './type-maps.js';

export interface ParsedField {
  fieldName: string;
  dbColumn: string;
  prismaType: string;
  nullable: boolean;
  dbTypeHint: string | null;
  defaultValue: string | null;
  isUnique: boolean;
}

export interface ParsedModel {
  modelName: string;
  table: string;
  dbSchema: string;
  fields: Record<string, ParsedField>;
  /** Each entry is an ordered list of DB column names forming a unique constraint */
  uniques: string[][];
  /** Each entry is an ordered list of DB column names forming an index */
  indexes: string[][];
}

export interface ParsedRelation {
  fromSchema: string;
  fromTable: string;
  fromCols: string[];
  toSchema: string;
  toTable: string;
  toCols: string[];
}

export interface ParsedSchema {
  models: Record<string, ParsedModel>;
  relations: ParsedRelation[];
}

/**
 * Resolves a schema path to an array of .prisma file paths.
 * Accepts either a single .prisma file or a directory.
 */
export function resolvePrismaFiles(schemaPath: string): string[] {
  const stat = statSync(schemaPath);
  if (stat.isDirectory()) {
    return readdirSync(schemaPath)
      .filter((f) => f.endsWith('.prisma'))
      .map((f) => join(schemaPath, f));
  }
  if (schemaPath.endsWith('.prisma')) return [schemaPath];
  throw new Error(`Schema path must be a .prisma file or a directory: ${schemaPath}`);
}

/**
 * Parses all given .prisma files and returns a unified schema representation
 * with model → table/field mappings and @relation FK definitions.
 */
export function parsePrismaFiles(filePaths: string[]): ParsedSchema {
  const models: Record<string, ParsedModel> = {};

  // ── Pass 1: model → table + fields ──────────────────────────────────────
  for (const filePath of filePaths) {
    const content = readFileSync(filePath, 'utf-8');

    for (const [, modelName, body] of content.matchAll(/model\s+(\w+)\s*\{([^}]+)\}/gs)) {
      const tableMatch = body.match(/@@map\("([^"]+)"\)/);
      const table = tableMatch ? tableMatch[1] : modelName;
      const dbSchema = body.match(/@@schema\("([^"]+)"\)/)?.[1] ?? 'public';

      const fields: Record<string, ParsedField> = {};
      const uniques: string[][] = [];
      const indexes: string[][] = [];

      for (const line of body.split('\n')) {
        const trimmed = line.trim();
        if (!trimmed || trimmed.startsWith('//') || trimmed.startsWith('@@')) continue;
        if (trimmed.includes('@relation')) continue;

        const m = trimmed.match(/^(\w+)\s+(\w+)(\?)?\s*(.*)?$/);
        if (!m) continue;
        const [, fieldName, prismaType, nullableMarker, rest = ''] = m;
        if (!PRISMA_SCALARS.has(prismaType)) continue;

        const mapMatch = rest.match(/(?<!@)@map\("([^"]+)"\)/);
        const dbColumn = mapMatch ? mapMatch[1] : fieldName;
        const dbHintMatch = rest.match(/@db\.(\w+)/);
        const dbTypeHint = dbHintMatch ? (DB_HINT_TO_PG[dbHintMatch[1]] ?? null) : null;
        const defaultValue = extractDefault(rest);
        const isUnique = rest.includes('@unique');

        fields[fieldName] = {
          fieldName,
          dbColumn,
          prismaType,
          nullable: !!nullableMarker,
          dbTypeHint,
          defaultValue,
          isUnique,
        };

        if (isUnique) uniques.push([dbColumn]);
      }

      // @@unique([...]) and @@index([...])
      for (const [, cols] of body.matchAll(/@@unique\(\[([^\]]+)\]/g)) {
        uniques.push(cols.split(',').map((f) => fields[f.trim()]?.dbColumn ?? f.trim()));
      }
      for (const [, cols] of body.matchAll(/@@index\(\[([^\]]+)\]/g)) {
        indexes.push(cols.split(',').map((f) => fields[f.trim()]?.dbColumn ?? f.trim()));
      }

      models[modelName] = { modelName, table, dbSchema, fields, uniques, indexes };
    }
  }

  // ── Pass 2: FK relations ─────────────────────────────────────────────────
  const relations: ParsedRelation[] = [];
  const relRegex = /\w+\s+(\w+)\s+@relation\(\s*fields:\s*\[([^\]]+)\]\s*,\s*references:\s*\[([^\]]+)\]/g;

  for (const filePath of filePaths) {
    const content = readFileSync(filePath, 'utf-8');

    for (const [, fromModelName, body] of content.matchAll(/model\s+(\w+)\s*\{([^}]+)\}/gs)) {
      const fromModel = models[fromModelName];
      if (!fromModel) continue;

      for (const [, toModelName, fieldsStr, refsStr] of body.matchAll(relRegex)) {
        const toModel = models[toModelName];
        if (!toModel) continue;

        const fromCols = fieldsStr.split(',').map((f) => fromModel.fields[f.trim()]?.dbColumn ?? f.trim());
        const toCols   = refsStr.split(',').map((f) => toModel.fields[f.trim()]?.dbColumn ?? f.trim());

        relations.push({
          fromSchema: fromModel.dbSchema, fromTable: fromModel.table, fromCols,
          toSchema: toModel.dbSchema,     toTable: toModel.table,     toCols,
        });
      }
    }
  }

  return { models, relations };
}
