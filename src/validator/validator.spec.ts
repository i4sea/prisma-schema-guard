import { describe, it, expect, vi, beforeEach } from 'vitest';
import { join } from 'path';

const FIXTURES = join(import.meta.dirname, '../../tests/fixtures/schemas');

// Mock the PostgresInspector so tests don't need a real DB
vi.mock('../inspector/postgres/postgres-inspector.js', () => ({
  PostgresInspector: vi.fn().mockImplementation(() => ({
    connect: vi.fn().mockResolvedValue(undefined),
    getColumns: vi.fn().mockResolvedValue({
      users: {
        id: { type: 'integer', nullable: false, default: "nextval('users_id_seq')" },
        email: { type: 'character varying', nullable: false, default: null },
        name: { type: 'text', nullable: true, default: null },
        created_at: { type: 'timestamp without time zone', nullable: false, default: null },
      },
    }),
    getForeignKeys: vi.fn().mockResolvedValue([]),
    getIndexes: vi.fn().mockResolvedValue([
      { table_name: 'users', is_unique: true, columns: ['email'] },
    ]),
    close: vi.fn().mockResolvedValue(undefined),
  })),
}));

describe('validate()', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('returns ok=true when schema matches DB', async () => {
    const { validate } = await import('./validator.js');
    const result = await validate({
      schemaPath: join(FIXTURES, 'simple.prisma'),
      databaseUrl: 'postgresql://test',
    });
    expect(result.ok).toBe(true);
    expect(result.issues).toHaveLength(0);
    expect(result.modelCount).toBe(1);
  });

  it('throws when DATABASE_URL is missing', async () => {
    const { validate } = await import('./validator.js');
    const savedUrl = process.env['DATABASE_URL'];
    delete process.env['DATABASE_URL'];
    try {
      await expect(
        validate({ schemaPath: join(FIXTURES, 'simple.prisma') })
      ).rejects.toThrow(/No database URL/);
    } finally {
      if (savedUrl) process.env['DATABASE_URL'] = savedUrl;
    }
  });

  it('respects --skip option', async () => {
    const { validate } = await import('./validator.js');
    const { PostgresInspector } = await import('../inspector/postgres/postgres-inspector.js');
    // Return a missing column to trigger COLUMN issue
    vi.mocked(PostgresInspector).mockImplementationOnce(() => ({
      connect: vi.fn().mockResolvedValue(undefined),
      getColumns: vi.fn().mockResolvedValue({ users: {} }), // no columns → TABLE passes, COLUMN fails
      getForeignKeys: vi.fn().mockResolvedValue([]),
      getIndexes: vi.fn().mockResolvedValue([]),
      close: vi.fn().mockResolvedValue(undefined),
    }) as never);

    const result = await validate({
      schemaPath: join(FIXTURES, 'simple.prisma'),
      databaseUrl: 'postgresql://test',
      skip: ['COLUMN', 'TYPE', 'NULL', 'DEFAULT', 'UNIQUE', 'INDEX', 'FK'],
    });
    // TABLE check should pass (users table key exists even if empty columns)
    const columnIssues = result.issues.filter((i) => i.category === 'COLUMN');
    expect(columnIssues).toHaveLength(0);
  });

  it('reports TABLE issue when table missing from DB', async () => {
    const { validate } = await import('./validator.js');
    const { PostgresInspector } = await import('../inspector/postgres/postgres-inspector.js');
    vi.mocked(PostgresInspector).mockImplementationOnce(() => ({
      connect: vi.fn().mockResolvedValue(undefined),
      getColumns: vi.fn().mockResolvedValue({}),
      getForeignKeys: vi.fn().mockResolvedValue([]),
      getIndexes: vi.fn().mockResolvedValue([]),
      close: vi.fn().mockResolvedValue(undefined),
    }) as never);

    const result = await validate({
      schemaPath: join(FIXTURES, 'simple.prisma'),
      databaseUrl: 'postgresql://test',
    });
    expect(result.ok).toBe(false);
    const tableIssue = result.issues.find((i) => i.category === 'TABLE');
    expect(tableIssue).toBeDefined();
    expect(tableIssue?.table).toBe('users');
  });
});
