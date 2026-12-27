/// <reference types="vitest/config" />
import {execSync} from 'node:child_process';
import react from '@vitejs/plugin-react';
import {defineConfig} from 'vite';
import game from './package.json' with {type: 'json'};

/** What a git command prints, or nothing if this copy has no git history. */
function git(command: string): string {
  try {
    return execSync(`git ${command}`, {encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore']}).trim();
  } catch { return ''; }
}

/** The last commit's date and short id. */
const lastCommit = git('log -1 --format="%cs · %h"');

/** package.json's version, with its last number raised by one for every commit since that version was set. */
function currentVersion(): string {
  const versionSetIn = git('log -1 --format=%H -G"\\"version\\":" -- package.json');
  const commitsSince = versionSetIn ? Number(git(`rev-list --count ${versionSetIn}..HEAD`)) : 0;
  const [major, minor, patch] = game.version.split('.').map(Number);
  return `${major}.${minor}.${patch + commitsSince}`;
}

export default defineConfig({
  // relative asset paths, so the built game runs from any folder of any site
  base: './',
  plugins: [react()],
  // for src/build.ts
  define: {__VERSION__: JSON.stringify(currentVersion()), __COMMIT__: JSON.stringify(lastCommit)},
  server: {
    // listen on the local network so the game can be tested on a phone
    host: true,
  },
  test: {
    include: ['src/**/*.test.ts'],
  },
});
