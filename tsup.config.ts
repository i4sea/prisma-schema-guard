import { defineConfig } from 'tsup';

export default defineConfig([
  // Main entry + nestjs subpath
  {
    entry: {
      index: 'src/index.ts',
      'nestjs/index': 'src/nestjs/index.ts',
    },
    format: ['esm', 'cjs'],
    dts: true,
    clean: true,
    sourcemap: true,
    external: ['pg', '@nestjs/common', '@nestjs/core', 'chokidar'],
    // Bundle picocolors and minimist inline (tiny, zero-dep)
    noExternal: ['picocolors', 'minimist'],
  },
  // CLI entry — ESM only, bundled
  {
    entry: { 'cli/index': 'src/cli/index.ts' },
    format: ['esm'],
    dts: false,
    sourcemap: false,
    external: ['pg'],
    noExternal: ['picocolors', 'minimist'],
    banner: { js: '#!/usr/bin/env node' },
  },
]);
