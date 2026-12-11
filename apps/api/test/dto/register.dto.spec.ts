
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { RegisterDto } from '../../src/auth/dto/register.dto.js';

describe('RegisterDto', () => {
  it('should accept valid registration data', async () => {
    const dto = plainToInstance(RegisterDto, {
      email: 'customer@example.com',
      password: 'StrongPassword@123',
      firstName: 'John',
      lastName: 'Doe',
    });

    const errors = await validate(dto);

    expect(errors).toHaveLength(0);
  });

  it('should normalize email to lowercase and trim whitespace', async () => {
    const dto = plainToInstance(RegisterDto, {
      email: '  CUSTOMER@EXAMPLE.COM  ',
      password: 'StrongPassword@123',
      firstName: 'John',
    });

    expect(dto.email).toBe('customer@example.com');
  });

  it('should reject an invalid email', async () => {
    const dto = plainToInstance(RegisterDto, {
      email: 'invalid-email',
      password: 'StrongPassword@123',
      firstName: 'John',
    });

    const errors = await validate(dto);

    expect(errors.some((error) => error.property === 'email')).toBe(true);
  });

  it('should reject passwords shorter than 12 characters', async () => {
    const dto = plainToInstance(RegisterDto, {
      email: 'customer@example.com',
      password: 'short',
      firstName: 'John',
    });

    const errors = await validate(dto);

    expect(errors.some((error) => error.property === 'password')).toBe(true);
  });

  it('should reject an empty first name', async () => {
    const dto = plainToInstance(RegisterDto, {
      email: 'customer@example.com',
      password: 'StrongPassword@123',
      firstName: '',
    });

    const errors = await validate(dto);

    expect(errors.some((error) => error.property === 'firstName')).toBe(true);
  });
});
