// Route tests run against their own database, never the dev one.
// CI sets TEST_DATABASE_URL; locally it defaults to a "lang_test" database in the Docker Postgres.
export const testDatabaseUrl =
  process.env.TEST_DATABASE_URL ?? 'postgresql://lang_user:lang_pass@localhost:5432/lang_test';

// Tests delete data, so refuse anything that doesn't look like a test database
if (!testDatabaseUrl.includes('test')) {
  throw new Error(`Refusing to run tests against a non-test database: ${testDatabaseUrl}`);
}
