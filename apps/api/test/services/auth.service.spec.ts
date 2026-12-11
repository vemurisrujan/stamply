
import {
  ConflictException,
  UnauthorizedException,
} from '@nestjs/common';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { AuthService } from '../../src/auth/auth.service.js';
import { PasswordService } from '../../src/auth/services/password.service.js';
import { PrismaService } from '../../src/prisma/prisma.service.js';

describe('AuthService', () => {
  const createUser = vi.fn();
  const findUnique = vi.fn();
  const hashPassword = vi.fn();
  const verifyPassword = vi.fn();

  const prisma = {
    user: {
      create: createUser,
      findUnique,
    },
  } as unknown as PrismaService;

  const passwordService = {
    hashPassword,
    verifyPassword,
  } as unknown as PasswordService;

  let service: AuthService;

  beforeEach(() => {
    vi.clearAllMocks();

    // Used to generate the dummy hash during service initialization.
    hashPassword.mockResolvedValue('dummy-password-hash');

    service = new AuthService(prisma, passwordService);
  });

  // Registration tests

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

  // Login tests

  it('should log in a user successfully', async () => {
    const createdAt = new Date();

    findUnique.mockResolvedValue({
      id: 'user-123',
      email: 'john@example.com',
      firstName: 'John',
      lastName: 'Doe',
      isActive: true,
      createdAt,
      passwordHash: 'stored-password-hash',
    });

    verifyPassword.mockResolvedValue(true);

    const result = await service.login({
      email: 'john@example.com',
      password: 'StrongPassword@123',
    });

    expect(result.success).toBe(true);
    expect(result.message).toBe('Credentials verified successfully');

    expect(result.data).toEqual({
      id: 'user-123',
      email: 'john@example.com',
      firstName: 'John',
      lastName: 'Doe',
      isActive: true,
      createdAt,
    });

    expect(result.data).not.toHaveProperty('passwordHash');

    expect(verifyPassword).toHaveBeenCalledWith(
      'StrongPassword@123',
      'stored-password-hash',
    );
  });

  it('should normalize email before database lookup', async () => {
    findUnique.mockResolvedValue({
      id: 'user-123',
      email: 'john@example.com',
      firstName: 'John',
      lastName: null,
      isActive: true,
      createdAt: new Date(),
      passwordHash: 'stored-password-hash',
    });

    verifyPassword.mockResolvedValue(true);

    await service.login({
      email: ' JOHN@EXAMPLE.COM ',
      password: 'StrongPassword@123',
    });

    expect(findUnique).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          email: 'john@example.com',
        },
      }),
    );
  });

  it('should reject an incorrect password with a generic error', async () => {
    findUnique.mockResolvedValue({
      id: 'user-123',
      email: 'john@example.com',
      firstName: 'John',
      lastName: null,
      isActive: true,
      createdAt: new Date(),
      passwordHash: 'stored-password-hash',
    });

    verifyPassword.mockResolvedValue(false);

    await expect(
      service.login({
        email: 'john@example.com',
        password: 'WrongPassword@123',
      }),
    ).rejects.toThrow(
      new UnauthorizedException('Invalid email or password'),
    );
  });

  it('should reject an unknown email with the same generic error', async () => {
    findUnique.mockResolvedValue(null);
    verifyPassword.mockResolvedValue(false);

    await expect(
      service.login({
        email: 'unknown@example.com',
        password: 'StrongPassword@123',
      }),
    ).rejects.toThrow(
      new UnauthorizedException('Invalid email or password'),
    );

    expect(verifyPassword).toHaveBeenCalledWith(
      'StrongPassword@123',
      'dummy-password-hash',
    );
  });

  it('should reject inactive accounts with the same generic error', async () => {
    findUnique.mockResolvedValue({
      id: 'user-123',
      email: 'john@example.com',
      firstName: 'John',
      lastName: null,
      isActive: false,
      createdAt: new Date(),
      passwordHash: 'stored-password-hash',
    });

    verifyPassword.mockResolvedValue(true);

    await expect(
      service.login({
        email: 'john@example.com',
        password: 'StrongPassword@123',
      }),
    ).rejects.toThrow(
      new UnauthorizedException('Invalid email or password'),
    );
  });

  it('should propagate unexpected login database errors', async () => {
    findUnique.mockRejectedValue(
      new Error('Database unavailable'),
    );

    await expect(
      service.login({
        email: 'john@example.com',
        password: 'StrongPassword@123',
      }),
    ).rejects.toThrow('Database unavailable');
  });
});
