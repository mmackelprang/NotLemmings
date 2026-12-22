import js from '@eslint/js';
import prettier from 'eslint-config-prettier';
import { defineConfig, globalIgnores } from 'eslint/config';
import tseslint from 'typescript-eslint';

const outside = 'The simulation must play out identically every time. See docs/ARCHITECTURE.md, section 2.';

export default defineConfig(
  globalIgnores(['dist', 'prototype', 'test-results', 'playwright-report']),
  js.configs.recommended,
  {
    files: ['**/*.ts'],
    extends: [tseslint.configs.strictTypeChecked, tseslint.configs.stylisticTypeChecked],
    languageOptions: { parserOptions: { projectService: true } },
    rules: {
      '@typescript-eslint/restrict-template-expressions': ['error', { allowNumber: true }],
      '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_' }],
    },
  },
  {
    // The rules and level data know nothing about the page, the clock or chance. tsconfig.sim.json
    // hides the page and Node from them, and these rules cover what is left.
    files: ['src/sim/**/*.ts', 'src/levels/**/*.ts'],
    rules: {
      'no-restricted-globals': [
        'error',
        { name: 'Date', message: outside },
        { name: 'globalThis', message: outside },
      ],
      'no-restricted-properties': ['error', { object: 'Math', property: 'random', message: outside }],
      'no-restricted-imports': [
        'error',
        { patterns: [{ regex: '^(?!\\./|\\.\\./sim/index\\.ts$)', message: outside }] },
      ],
    },
  },
  prettier,
);
