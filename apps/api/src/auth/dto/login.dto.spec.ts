import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { LoginDto } from './login.dto';

describe('LoginDto', () => {
    const validPayload = {
        email: 'owner@example.com',
        password: 'YourPassword123!',
    };

    it('accepts valid credentials', async () => {
        const dto = plainToInstance(LoginDto, validPayload);

        const errors = await validate(dto);

        expect(errors).toHaveLength(0);
    });

    it('rejects an invalid email', async () => {
        const dto = plainToInstance(LoginDto, {
            ...validPayload,
            email: 'invalid-email',
        });

        const errors = await validate(dto);

        expect(errors.some((error) => error.property === 'email')).toBe(true);
    });

    it('rejects an empty password', async () => {
        const dto = plainToInstance(LoginDto, {
            ...validPayload,
            password: '',
        });

        const errors = await validate(dto);

        expect(errors.some((error) => error.property === 'password')).toBe(true);
    });

    it('rejects a non-string password', async () => {
        const dto = plainToInstance(LoginDto, {
            ...validPayload,
            password: 123456,
        });

        const errors = await validate(dto);

        expect(errors.some((error) => error.property === 'password')).toBe(true);
    });

    it('rejects an email longer than 255 characters', async () => {
        const dto = plainToInstance(LoginDto, {
            ...validPayload,
            email: `${'a'.repeat(245)}@example.com`,
        });

        const errors = await validate(dto);

        expect(errors.some((error) => error.property === 'email')).toBe(true);
    });

    it('rejects a password longer than 128 characters', async () => {
        const dto = plainToInstance(LoginDto, {
            ...validPayload,
            password: 'a'.repeat(129),
        });

        const errors = await validate(dto);

        expect(errors.some((error) => error.property === 'password')).toBe(true);
    });
});