
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthController } from '../../src/auth/auth.controller.js';
import { AuthService } from '../../src/auth/auth.service.js';
import { RegisterDto } from '../../src/auth/dto/register.dto.js';

describe('AuthController', () => {
  const register = vi.fn();
  let controller: AuthController;

  beforeEach(() => {
    vi.clearAllMocks();

    controller = new AuthController({
      register,
    } as unknown as AuthService);
  });

  it('should delegate registration to AuthService', async () => {
    const dto: RegisterDto = {
      email: 'john@example.com',
      password: 'StrongPassword@123',
      firstName: 'John',
      lastName: 'Doe',
    };

    const expectedResponse = {
      success: true,
      message: 'Account registered successfully',
      data: {
        id: 'user-123',
        email: 'john@example.com',
      },
    };

    register.mockResolvedValue(expectedResponse);

    const result = await controller.register(dto);

    expect(register).toHaveBeenCalledWith(dto);
    expect(result).toEqual(expectedResponse);
  });

  it('should propagate registration errors', async () => {
    const error = new Error('Registration failed');

    register.mockRejectedValue(error);

    await expect(
      controller.register({
        email: 'john@example.com',
        password: 'StrongPassword@123',
        firstName: 'John',
      }),
    ).rejects.toThrow('Registration failed');
  });
});
