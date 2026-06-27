import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['packages/*/src/**/*.test.ts', 'services/*/src/**/*.test.ts', 'clients/*/src/**/*.test.ts'],
    globals: true,
    environment: 'jsdom',
    setupFiles: [],
  },
});
