import { PostgresInspector } from '../inspector/postgres/postgres-inspector.js';
import { parsePrismaFiles, resolvePrismaFiles } from '../parser/schema-parser.js';
import { autoLocateSchema } from '../config/schema-locator.js';
import { checkTables } from './rules/table-rule.js';
import { checkColumns } from './rules/column-rule.js';
import { checkTypes } from './rules/type-rule.js';
import { checkNullability } from './rules/null-rule.js';
import { checkDefaults } from './rules/default-rule.js';
import { checkForeignKeys } from './rules/fk-rule.js';
import { checkUniques } from './rules/unique-rule.js';
import { checkIndexes } from './rules/index-rule.js';
import type { ValidateOptions, ValidationResult, ValidationCategory } from '../types.js';
import { ALL_CATEGORIES } from '../types.js';

export async function validate(options: ValidateOptions = {}): Promise<ValidationResult> {
  const start = Date.now();

  // Resolve which categories to check
  const activeCategories = new Set<ValidationCategory>(
    options.only ?? ALL_CATEGORIES
  );
  if (options.skip) {
    for (const cat of options.skip) activeCategories.delete(cat);
  }

  // Resolve schema path
  const schemaPath = options.schemaPath ?? autoLocateSchema();
  const prismaFiles = resolvePrismaFiles(schemaPath);

  if (!prismaFiles.length) {
    throw new Error(`No .prisma files found at: ${schemaPath}`);
  }

  // Parse schema
  const { models, relations } = parsePrismaFiles(prismaFiles);
  const modelList = Object.values(models);
  const modelCount = modelList.length;

  if (!modelCount) {
    return buildResult([], modelCount, relations.length, start);
  }

  // Resolve DB URL
  const databaseUrl = options.databaseUrl ?? process.env['DATABASE_URL'];
  if (!databaseUrl) {
    throw new Error('No database URL provided. Set DATABASE_URL or pass databaseUrl in options.');
  }

  const inspector = new PostgresInspector(databaseUrl);

  // Connect with optional abort signal timeout
  if (options.signal) {
    await Promise.race([
      inspector.connect(),
      new Promise<never>((_, reject) => {
        options.signal!.addEventListener('abort', () => reject(new Error('Validation aborted')));
      }),
    ]);
  } else {
    await inspector.connect();
  }

  try {
    const tableSchemas = modelList.map((m) => [m.dbSchema, m.table] as [string, string]);
    const tableNames = modelList.map((m) => m.table);
    const fromTables = [...new Set(relations.map((r) => r.fromTable))];

    // Run DB queries in parallel for performance
    const [dbCols, fkRows, indexRows] = await Promise.all([
      activeCategories.has('TABLE') ||
      activeCategories.has('COLUMN') ||
      activeCategories.has('TYPE') ||
      activeCategories.has('NULL') ||
      activeCategories.has('DEFAULT')
        ? inspector.getColumns(tableSchemas)
        : Promise.resolve({}),
      activeCategories.has('FK') && fromTables.length
        ? inspector.getForeignKeys(fromTables)
        : Promise.resolve([]),
      activeCategories.has('UNIQUE') || activeCategories.has('INDEX')
        ? inspector.getIndexes(tableNames)
        : Promise.resolve([]),
    ]);

    // Run only active rules
    const allIssues = [
      ...(activeCategories.has('TABLE')   ? checkTables(modelList, dbCols)           : []),
      ...(activeCategories.has('COLUMN')  ? checkColumns(modelList, dbCols)          : []),
      ...(activeCategories.has('TYPE')    ? checkTypes(modelList, dbCols)            : []),
      ...(activeCategories.has('NULL')    ? checkNullability(modelList, dbCols)      : []),
      ...(activeCategories.has('DEFAULT') ? checkDefaults(modelList, dbCols)         : []),
      ...(activeCategories.has('FK')      ? checkForeignKeys(relations, fkRows)      : []),
      ...(activeCategories.has('UNIQUE')  ? checkUniques(modelList, indexRows)       : []),
      ...(activeCategories.has('INDEX')   ? checkIndexes(modelList, indexRows)       : []),
    ];

    return buildResult(allIssues, modelCount, relations.length, start);
  } finally {
    await inspector.close();
  }
}

function buildResult(
  issues: ReturnType<typeof checkTables>,
  modelCount: number,
  relationCount: number,
  start: number
): ValidationResult {
  const summary = Object.fromEntries(
    ALL_CATEGORIES.map((c) => [c, issues.filter((i) => i.category === c).length])
  ) as Record<ValidationCategory, number>;

  return {
    ok: issues.length === 0,
    modelCount,
    relationCount,
    issues,
    durationMs: Date.now() - start,
    summary,
  };
}
