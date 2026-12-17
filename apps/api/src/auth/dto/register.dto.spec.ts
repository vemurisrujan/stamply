import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { RegisterDto } from './register.dto';

describe('RegisterDto', () => {
  const validInput = {
    name: 'Test User',
    email: 'test@example.com',
    password: 'StrongPassword123!',
    businessName: 'Test Cafe',
  };

  it('should accept valid registration data', async () => {
    const dto = plainToInstance(RegisterDto, validInput);

    const errors = await validate(dto);

    expect(errors).toHaveLength(0);
  });

  it('should reject an invalid email address', async () => {
    const dto = plainToInstance(RegisterDto, {
      ...validInput,
      email: 'invalid-email',
    });

    const errors = await validate(dto);

    expect(errors.some((error) => error.property === 'email')).toBe(true);
  });

  it('should reject a password shorter than 12 characters', async () => {
    const dto = plainToInstance(RegisterDto, {
      ...validInput,
      password: 'Short123!',
    });

    const errors = await validate(dto);

    expect(errors.some((error) => error.property === 'password')).toBe(true);
  });

  it('should reject a missing business name', async () => {
    const { businessName, ...input } = validInput;
    void businessName;

    const dto = plainToInstance(RegisterDto, input);

    const errors = await validate(dto);

    expect(errors.some((error) => error.property === 'businessName')).toBe(
      true,
    );
  });

  it('should reject an empty name', async () => {
    const dto = plainToInstance(RegisterDto, {
      ...validInput,
      name: '',
    });

    const errors = await validate(dto);

    expect(errors.some((error) => error.property === 'name')).toBe(true);
  });

  it('should reject a whitespace-only name', async () => {
    const dto = plainToInstance(RegisterDto, {
      ...validInput,
      name: '   ',
    });

    const errors = await validate(dto);

    expect(errors.some((error) => error.property === 'name')).toBe(true);
  });

  it('should reject a whitespace-only business name', async () => {
    const dto = plainToInstance(RegisterDto, {
      ...validInput,
      businessName: '   ',
    });

    const errors = await validate(dto);

    expect(errors.some((error) => error.property === 'businessName')).toBe(
      true,
    );
  });
});
