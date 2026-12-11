
import dotenv from 'dotenv';
import path from 'node:path';

dotenv.config({
  path: path.resolve(import.meta.dirname, '../../../../.env'),
});

function validateEnvironment(): void {
  const accessSecret = process.env.JWT_ACCESS_SECRET;
  const accessExpiresIn = process.env.JWT_ACCESS_EXPIRES_IN;
  const refreshExpiresIn = process.env.JWT_REFRESH_EXPIRES_IN;

  if (!accessSecret || accessSecret.trim().length < 64) {
    throw new Error(
      'Invalid environment: JWT_ACCESS_SECRET is required and must be at least 64 characters.',
    );
  }

  if (/\s/.test(accessSecret)) {
    throw new Error(
      'Invalid environment: JWT_ACCESS_SECRET must not contain whitespace.',
    );
  }

  const validDuration = /^[1-9]\d*(ms|s|m|h|d|w)$/;

  if (!accessExpiresIn || !validDuration.test(accessExpiresIn)) {
    throw new Error(
      'Invalid environment: JWT_ACCESS_EXPIRES_IN must be a positive duration, e.g. 10m.',
    );
  }

  if (!refreshExpiresIn || !validDuration.test(refreshExpiresIn)) {
    throw new Error(
      'Invalid environment: JWT_REFRESH_EXPIRES_IN must be a positive duration, e.g. 7d.',
    );
  }
}

validateEnvironment();
