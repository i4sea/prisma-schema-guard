#!/usr/bin/env node
// CJS shim — forwards to the ESM CLI bundle
import('../dist/cli/index.js').catch((err) => {
  console.error(err);
  process.exit(2);
});
