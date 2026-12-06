import { defineConfig } from 'vitest/config';
import { testDatabaseUrl } from './src/test/database.js';

export default defineConfig({
  test: {
    env: { JWT_SECRET: 'test-secret', DATABASE_URL: testDatabaseUrl },
    globalSetup: ['./src/test/global-setup.ts'],
  },
});
