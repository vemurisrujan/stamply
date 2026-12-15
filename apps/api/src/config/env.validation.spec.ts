import { envValidationSchema } from './env.validation';

describe('Environment validation', () => {
  const validEnvironment = {
    DATABASE_URL: 'postgresql://user:password@localhost:5432/stamply',
    JWT_SECRET: 'a'.repeat(64),
  };

  it('should accept valid environment variables', () => {
    const { error, value } =
      envValidationSchema.validate(validEnvironment);

    expect(error).toBeUndefined();
    expect(value.JWT_ACCESS_TOKEN_TTL).toBe(900);
    expect(value.JWT_ISSUER).toBe('stamply-api');
    expect(value.JWT_AUDIENCE).toBe('stamply-web');
  });

  it('should reject a missing JWT secret', () => {
    const { error } = envValidationSchema.validate({
      DATABASE_URL: validEnvironment.DATABASE_URL,
    });

    expect(error).toBeDefined();
  });

  it('should reject a JWT secret shorter than 64 characters', () => {
    const { error } = envValidationSchema.validate({
      ...validEnvironment,
      JWT_SECRET: 'a'.repeat(32),
    });

    expect(error).toBeDefined();
  });

  it('should reject a non-hexadecimal JWT secret', () => {
    const { error } = envValidationSchema.validate({
      ...validEnvironment,
      JWT_SECRET: 'z'.repeat(64),
    });

    expect(error).toBeDefined();
  });

  it('should reject an access token lifetime above one hour', () => {
    const { error } = envValidationSchema.validate({
      ...validEnvironment,
      JWT_ACCESS_TOKEN_TTL: 7200,
    });

    expect(error).toBeDefined();
  });
});