import path from 'path';
import {fileURLToPath} from 'url';
import {defineConfig} from 'vitest/config';

const dirname = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: ['./setupTests.ts'],
    css: {modules: {classNameStrategy: 'non-scoped'}},
    exclude: ['**/node_modules/**', '**/dist/**', '.erb/**', 'release/**', 'e2e/**'],
    coverage: {
      provider: 'v8',
      reporter: ['text-summary', 'html', 'lcov'],
      reportsDirectory: 'coverage',
      include: ['src/**/*.{ts,tsx}'],
      exclude: ['src/**/*.test.{ts,tsx}', 'src/**/*.d.ts', 'src/common/deviceList.ts'],
      // Ratchet: the floor is the coverage measured when it was introduced
      // (unit tests only — e2e covers most UI). Raise it as tests are added.
      thresholds: {statements: 33, branches: 30, functions: 30, lines: 33},
    },
  },
  resolve: {
    alias: {
      renderer: path.resolve(dirname, 'src/renderer'),
      common: path.resolve(dirname, 'src/common'),
      main: path.resolve(dirname, 'src/main'),
      store: path.resolve(dirname, 'src/store'),
    },
  },
});
