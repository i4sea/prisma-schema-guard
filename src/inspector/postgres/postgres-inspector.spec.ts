import { describe, it, expect, vi, beforeEach } from 'vitest';

// Mock the pg module
vi.mock('pg', () => {
  const query = vi.fn();
  const connect = vi.fn().mockResolvedValue(undefined);
  const end = vi.fn().mockResolvedValue(undefined);
  return {
    Client: vi.fn().mockImplementation(() => ({ query, connect, end })),
  };
});

describe('PostgresInspector', () => {
  beforeEach(() => vi.clearAllMocks());

  it('getColumns builds correct DbColumns map', async () => {
    const { Client } = await import('pg');
    vi.mocked(Client).mockImplementationOnce(() => ({
      connect: vi.fn().mockResolvedValue(undefined),
      end: vi.fn().mockResolvedValue(undefined),
      query: vi.fn().mockResolvedValue({
        rows: [
          { table_schema: 'public', table_name: 'users', column_name: 'id', data_type: 'integer', is_nullable: 'NO', column_default: "nextval('users_id_seq')" },
          { table_schema: 'public', table_name: 'users', column_name: 'email', data_type: 'character varying', is_nullable: 'NO', column_default: null },
        ],
      }),
    } as never));

    const { PostgresInspector } = await import('./postgres-inspector.js');
    const inspector = new PostgresInspector('postgresql://test');
    await inspector.connect();
    const cols = await inspector.getColumns([['public', 'users']]);

    expect(cols['users']['id']).toEqual({ type: 'integer', nullable: false, default: "nextval('users_id_seq')" });
    expect(cols['users']['email']).toEqual({ type: 'character varying', nullable: false, default: null });
  });

  it('getIndexes normalises pg array literal columns', async () => {
    const { Client } = await import('pg');
    vi.mocked(Client).mockImplementationOnce(() => ({
      connect: vi.fn().mockResolvedValue(undefined),
      end: vi.fn().mockResolvedValue(undefined),
      query: vi.fn().mockResolvedValue({
        rows: [
          { table_name: 'users', is_unique: true, columns: '{email}' },
        ],
      }),
    } as never));

    const { PostgresInspector } = await import('./postgres-inspector.js');
    const inspector = new PostgresInspector('postgresql://test');
    await inspector.connect();
    const rows = await inspector.getIndexes(['users']);

    expect(rows[0].columns).toEqual(['email']);
    expect(rows[0].is_unique).toBe(true);
  });

  it('returns empty arrays for empty inputs', async () => {
    const { PostgresInspector } = await import('./postgres-inspector.js');
    const inspector = new PostgresInspector('postgresql://test');
    expect(await inspector.getColumns([])).toEqual({});
    expect(await inspector.getForeignKeys([])).toEqual([]);
    expect(await inspector.getIndexes([])).toEqual([]);
  });
});
