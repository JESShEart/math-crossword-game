/// <reference types="vitest/config" />
import {execSync} from 'node:child_process';
import react from '@vitejs/plugin-react';
import {defineConfig} from 'vite';
import game from './package.json' with {type: 'json'};

/** The last commit's date and short id, or nothing if this copy has no git history. */
function lastCommit(): string {
  try {
    return execSync('git log -1 --format="%cs · %h"', {encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore']}).trim();
  } catch { return ''; }
}

export default defineConfig({
  // relative asset paths, so the built game runs from any folder of any site
  base: './',
  plugins: [react()],
  // for src/build.ts
  define: {__VERSION__: JSON.stringify(game.version), __COMMIT__: JSON.stringify(lastCommit())},
  server: {
    // listen on the local network so the game can be tested on a phone
    host: true,
  },
  test: {
    include: ['src/**/*.test.ts'],
  },
});
