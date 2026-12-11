
import { UnauthorizedException } from '@nestjs/common';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { AuthController } from '../../src/auth/auth.controller.js';
import { AuthService } from '../../src/auth/auth.service.js';
import { RegisterDto } from '../../src/auth/dto/register.dto.js';
import { LoginDto } from '../../src/auth/dto/login.dto.js';

describe('AuthController', () => {
  const register = vi.fn();
  const login = vi.fn();

  let controller: AuthController;

  beforeEach(() => {
    vi.clearAllMocks();

    controller = new AuthController({
      register,
      login,
    } as unknown as AuthService);
  });

  // Registration tests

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

  // Login tests

  it('should delegate login to AuthService', async () => {
    const dto: LoginDto = {
      email: 'john@example.com',
      password: 'StrongPassword@123',
    };

    const expectedResponse = {
      success: true,
      message: 'Credentials verified successfully',
      data: {
        id: 'user-123',
        email: 'john@example.com',
        firstName: 'John',
        lastName: 'Doe',
        isActive: true,
        createdAt: new Date(),
      },
    };

    login.mockResolvedValue(expectedResponse);

    const result = await controller.login(dto);

    expect(login).toHaveBeenCalledWith(dto);
    expect(result).toEqual(expectedResponse);
  });

  it('should propagate invalid login credentials', async () => {
    const error = new UnauthorizedException(
      'Invalid email or password',
    );

    login.mockRejectedValue(error);

    await expect(
      controller.login({
        email: 'john@example.com',
        password: 'WrongPassword@123',
      }),
    ).rejects.toThrow(UnauthorizedException);

    expect(login).toHaveBeenCalled();
  });

  // Authenticated user context tests

  it('should return the authenticated user context', () => {
    const request = {
      user: {
        sub: 'user-123',
        membershipId: 'membership-123',
        tenantId: 'tenant-123',
        role: 'OWNER' as const,
      },
    };

    const result = controller.getMe(request as any);

    expect(result).toEqual({
      success: true,
      message: 'Authenticated user context retrieved successfully',
      data: {
        userId: 'user-123',
        membershipId: 'membership-123',
        tenantId: 'tenant-123',
        role: 'OWNER',
      },
    });
  });

  it('should return the correct role for a staff member', () => {
    const request = {
      user: {
        sub: 'user-456',
        membershipId: 'membership-456',
        tenantId: 'tenant-456',
        role: 'STAFF' as const,
      },
    };

    const result = controller.getMe(request as any);

    expect(result.data.role).toBe('STAFF');
    expect(result.data.userId).toBe('user-456');
  });
});
