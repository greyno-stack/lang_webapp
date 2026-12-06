import { execSync } from 'node:child_process';
import { testDatabaseUrl } from './database.js';

// Runs once before all test files: creates the test database if needed and applies migrations
export default function setup() {
  execSync('pnpm exec prisma migrate deploy', {
    stdio: 'inherit',
    env: { ...process.env, DATABASE_URL: testDatabaseUrl },
  });
}
