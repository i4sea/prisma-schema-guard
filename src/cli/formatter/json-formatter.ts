import type { ValidationResult } from '../../types.js';

export function formatJson(result: ValidationResult): string {
  return JSON.stringify(result, null, 2);
}
