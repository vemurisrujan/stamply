
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { LoginDto } from '../../src/auth/dto/login.dto.js';

describe('LoginDto', () => {
  it('should accept valid login data', async () => {
    const dto = plainToInstance(LoginDto, {
      email: 'john@example.com',
      password: 'SecurePassword@2026',
    });

    const errors = await validate(dto);

    expect(errors).toHaveLength(0);
  });

  it('should normalize email to lowercase and trim whitespace', async () => {
    const dto = plainToInstance(LoginDto, {
      email: ' JOHN@EXAMPLE.COM ',
      password: 'SecurePassword@2026',
    });

    expect(dto.email).toBe('john@example.com');

    const errors = await validate(dto);
    expect(errors).toHaveLength(0);
  });

  it('should reject an invalid email', async () => {
    const dto = plainToInstance(LoginDto, {
      email: 'invalid-email',
      password: 'SecurePassword@2026',
    });

    const errors = await validate(dto);

    expect(errors.some((error) => error.property === 'email')).toBe(true);
  });

  it('should reject passwords shorter than 12 characters', async () => {
    const dto = plainToInstance(LoginDto, {
      email: 'john@example.com',
      password: 'Short1',
    });

    const errors = await validate(dto);

    expect(errors.some((error) => error.property === 'password')).toBe(true);
  });

  it('should reject passwords longer than 128 characters', async () => {
    const dto = plainToInstance(LoginDto, {
      email: 'john@example.com',
      password: 'A'.repeat(129),
    });

    const errors = await validate(dto);

    expect(errors.some((error) => error.property === 'password')).toBe(true);
  });

  it('should reject unexpected properties', async () => {
    const dto = plainToInstance(LoginDto, {
      email: 'john@example.com',
      password: 'SecurePassword@2026',
      isAdmin: true,
    });

    const errors = await validate(dto, {
      whitelist: true,
      forbidNonWhitelisted: true,
    });

    expect(errors.some((error) => error.property === 'isAdmin')).toBe(true);
  });
});
