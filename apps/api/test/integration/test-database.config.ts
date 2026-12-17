import 'dotenv/config';
import dotenv from 'dotenv';
import path from 'node:path';

dotenv.config({
  path: path.resolve(__dirname, '../../../../.env'),
});

export function getTestDatabaseUrl(): string {
  const databaseUrl = process.env.DATABASE_URL;

  if (!databaseUrl) {
    throw new Error('DATABASE_URL is not configured');
  }

  const url = new URL(databaseUrl);

  if (url.pathname !== '/stamply_test') {
    throw new Error(
      'Integration tests can only run against the stamply_test database',
    );
  }

  return databaseUrl;
}
