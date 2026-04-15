import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
    globals: true,
    include: ['src/**/*.test.ts', 'src/**/*.spec.ts'],
    exclude: ['src/data/**'],
    coverage: {
      provider: 'v8',
      reporter: ['text', 'html'],
      include: ['src/**/*.ts'],
      exclude: ['src/data/**', 'src/**/*.spec.ts', 'src/**/*.test.ts', 'src/index.ts', 'src/data-source.ts'],
      thresholds: {
        lines: 70,
        functions: 70,
        branches: 60
      }
    }
  }
});
