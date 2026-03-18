import { describe, it, expect } from 'vitest';
import { join } from 'path';
import { parsePrismaFiles, resolvePrismaFiles } from './schema-parser.js';

const FIXTURES = join(import.meta.dirname, '../../tests/fixtures/schemas');

describe('resolvePrismaFiles', () => {
  it('resolves a single .prisma file', () => {
    const files = resolvePrismaFiles(join(FIXTURES, 'simple.prisma'));
    expect(files).toHaveLength(1);
    expect(files[0]).toMatch(/simple\.prisma$/);
  });

  it('resolves all .prisma files in a directory', () => {
    const files = resolvePrismaFiles(join(FIXTURES, 'multi-schema'));
    expect(files.length).toBeGreaterThanOrEqual(2);
    expect(files.every((f) => f.endsWith('.prisma'))).toBe(true);
  });

  it('throws for non-.prisma file', () => {
    expect(() => resolvePrismaFiles(join(FIXTURES, 'some-file.txt'))).toThrow();
  });
});

describe('parsePrismaFiles — simple schema', () => {
  const files = resolvePrismaFiles(join(FIXTURES, 'simple.prisma'));
  const { models, relations } = parsePrismaFiles(files);

  it('parses the User model', () => {
    expect(models['User']).toBeDefined();
    expect(models['User'].table).toBe('users');
    expect(models['User'].dbSchema).toBe('public');
  });

  it('maps fields correctly', () => {
    const fields = models['User'].fields;
    expect(fields['id'].dbColumn).toBe('id');
    expect(fields['id'].prismaType).toBe('Int');
    expect(fields['id'].nullable).toBe(false);
    expect(fields['id'].defaultValue).toBe('autoincrement()');

    expect(fields['email'].isUnique).toBe(true);

    expect(fields['name'].nullable).toBe(true);

    expect(fields['createdAt'].dbColumn).toBe('created_at');
    expect(fields['createdAt'].prismaType).toBe('DateTime');
  });

  it('extracts no relations from simple schema', () => {
    expect(relations).toHaveLength(0);
  });
});

describe('parsePrismaFiles — legacy-mapped schema', () => {
  const files = resolvePrismaFiles(join(FIXTURES, 'legacy-mapped.prisma'));
  const { models, relations } = parsePrismaFiles(files);

  it('parses Station model with @@map and @@schema', () => {
    expect(models['Station'].table).toBe('pre_estacao');
    expect(models['Station'].dbSchema).toBe('public');
  });

  it('parses Decimal fields correctly', () => {
    const { latitude, longitude, depth } = models['StationRegion'].fields;
    expect(latitude.prismaType).toBe('Decimal');
    expect(latitude.nullable).toBe(true);
    expect(longitude.dbColumn).toBe('esr_longitude');
    expect(depth.dbColumn).toBe('esr_profundidade_homologada');
  });

  it('parses @db.VarChar hint', () => {
    const desc = models['Station'].fields['description'];
    expect(desc.dbTypeHint).toBe('character varying');
  });

  it('parses dbgenerated() default on Location.id', () => {
    const id = models['Location'].fields['id'];
    expect(id.defaultValue).toBe('dbgenerated()');
  });

  it('extracts FK relation', () => {
    expect(relations).toHaveLength(1);
    expect(relations[0].fromTable).toBe('pre_estacao_regiao');
    expect(relations[0].toTable).toBe('pre_estacao');
    expect(relations[0].fromCols).toEqual(['estacao_cod']);
    expect(relations[0].toCols).toEqual(['estacao_cod']);
  });
});

describe('parsePrismaFiles — multi-schema directory', () => {
  const files = resolvePrismaFiles(join(FIXTURES, 'multi-schema'));
  const { models } = parsePrismaFiles(files);

  it('parses models from both files', () => {
    expect(models['User']).toBeDefined();
    expect(models['Post']).toBeDefined();
  });
});
