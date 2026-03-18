import minimist from 'minimist';
import type { ValidationCategory } from '../types.js';
import { ALL_CATEGORIES } from '../types.js';

export interface CliArgs {
  schema?: string;
  url?: string;
  only?: ValidationCategory[];
  skip?: ValidationCategory[];
  failOn?: ValidationCategory[];
  json: boolean;
  quiet: boolean;
  color: boolean;
  help: boolean;
  version: boolean;
}

function parseCategories(raw: string | undefined): ValidationCategory[] | undefined {
  if (!raw) return undefined;
  const parts = raw.toUpperCase().split(',').map((s) => s.trim()) as ValidationCategory[];
  const invalid = parts.filter((p) => !ALL_CATEGORIES.includes(p));
  if (invalid.length) {
    throw new Error(
      `Unknown categories: ${invalid.join(', ')}. Valid values: ${ALL_CATEGORIES.join(', ')}`
    );
  }
  return parts;
}

export function parseArgs(argv: string[]): CliArgs {
  const parsed = minimist(argv, {
    string: ['schema', 'url', 'only', 'skip', 'fail-on'],
    boolean: ['json', 'quiet', 'color', 'help', 'version'],
    default: { color: true },
    alias: { h: 'help', v: 'version' },
  });

  return {
    schema: parsed['schema'] as string | undefined,
    url: parsed['url'] as string | undefined,
    only: parseCategories(parsed['only'] as string | undefined),
    skip: parseCategories(parsed['skip'] as string | undefined),
    failOn: parseCategories(parsed['fail-on'] as string | undefined),
    json: Boolean(parsed['json']),
    quiet: Boolean(parsed['quiet']),
    color: Boolean(parsed['color']),
    help: Boolean(parsed['help']),
    version: Boolean(parsed['version']),
  };
}
