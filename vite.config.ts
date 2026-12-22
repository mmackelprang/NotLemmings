import { execFileSync } from 'node:child_process';
import { defineConfig } from 'vitest/config';

/** The commit this build came from, so a deployed page can be checked against the repository. */
function commit(): string {
  try {
    return execFileSync('git', ['rev-parse', '--short', 'HEAD'], { encoding: 'utf8' }).trim();
  } catch {
    return 'unknown';
  }
}

export default defineConfig({
  // Relative links, so the build works from any folder of a static host.
  base: './',
  define: { __COMMIT__: JSON.stringify(commit()) },
  // Every browser the game supports can do this itself.
  build: { modulePreload: { polyfill: false } },
  test: { include: ['tests/**/*.test.ts'] },
});
