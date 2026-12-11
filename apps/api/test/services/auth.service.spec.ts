
import { ConflictException } from '@nestjs/common';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthService } from '../../src/auth/auth.service.js';
import { PrismaService } from '../../src/prisma/prisma.service.js';
import { PasswordService } from '../../src/auth/password.service.js';

describe('AuthService', () => {
  const createUser = vi.fn();
  const hashPassword = vi.fn();

  const prisma = {
    user: {
      create: createUser,
    },
  } as unknown as PrismaService;

  const passwordService = {
    hashPassword,
  } as unknown as PasswordService;

  let service: AuthService;

  beforeEach(() => {
    vi.clearAllMocks();
    service = new AuthService(prisma, passwordService);
  });

  it('should register a user successfully', async () => {
    hashPassword.mockResolvedValue('hashed-password');

    createUser.mockResolvedValue({
      id: 'user-123',
      email: 'john@example.com',
      firstName: 'John',
      lastName: 'Doe',
      isActive: true,
      createdAt: new Date(),
    });

    const result = await service.register({
      email: 'john@example.com',
      password: 'StrongPassword@123',
      firstName: 'John',
      lastName: 'Doe',
    });

    expect(result.success).toBe(true);
    expect(result.data.email).toBe('john@example.com');

    expect(createUser).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          email: 'john@example.com',
          passwordHash: 'hashed-password',
        }),
      }),
    );

    expect(result.data).not.toHaveProperty('passwordHash');
  });

  it('should normalize email before saving', async () => {
    hashPassword.mockResolvedValue('hashed-password');
    createUser.mockResolvedValue({
      id: 'user-123',
      email: 'john@example.com',
      firstName: 'John',
      lastName: null,
      isActive: true,
      createdAt: new Date(),
    });

    await service.register({
      email: ' JOHN@EXAMPLE.COM ',
      password: 'StrongPassword@123',
      firstName: ' John ',
    });

    expect(createUser).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          email: 'john@example.com',
          firstName: 'John',
          lastName: null,
        }),
      }),
    );
  });

  it('should reject duplicate email registration', async () => {
    hashPassword.mockResolvedValue('hashed-password');
    createUser.mockRejectedValue({ code: 'P2002' });

    await expect(
      service.register({
        email: 'john@example.com',
        password: 'StrongPassword@123',
        firstName: 'John',
      }),
    ).rejects.toThrow(ConflictException);
  });

  it('should propagate unexpected database errors', async () => {
    const databaseError = new Error('Database unavailable');

    hashPassword.mockResolvedValue('hashed-password');
    createUser.mockRejectedValue(databaseError);

    await expect(
      service.register({
        email: 'john@example.com',
        password: 'StrongPassword@123',
        firstName: 'John',
      }),
    ).rejects.toThrow('Database unavailable');
  });
});
