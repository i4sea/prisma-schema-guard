import { parseArgs } from './args.js';
import { run } from './runner.js';

const args = parseArgs(process.argv.slice(2));
run(args).catch((err: unknown) => {
  const msg = err instanceof Error ? err.message : String(err);
  process.stderr.write(`Unexpected error: ${msg}\n`);
  process.exit(2);
});
