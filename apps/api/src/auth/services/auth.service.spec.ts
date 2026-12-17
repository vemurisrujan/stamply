jest.mock('../../prisma/prisma.service', () => ({
  PrismaService: class MockPrismaService {},
}));

import {
  ConflictException,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { PrismaService } from '../../prisma/prisma.service';
import { PasswordService } from './password.service';
import { AuthService } from './auth.service';
import { JwtAccessTokenService } from './jwt-access-token.service';
import { LoginDto } from '../dto/login.dto';

describe('AuthService', () => {
  let service: AuthService;

  const mockUserId = '550e8400-e29b-41d4-a716-446655440000';
  const mockTenantId = '550e8400-e29b-41d4-a716-446655440001';

  const mockJwtAccessTokenService = {
    issueAccessToken: jest.fn(),
  };

  const mockProfile = {
    id: mockUserId,
    email: 'test@example.com',
    name: 'Test User',
    createdAt: new Date('2026-01-01T00:00:00.000Z'),
    updatedAt: new Date('2026-01-02T00:00:00.000Z'),
  };

  const mockTenant = {
    id: mockTenantId,
    name: 'Test Cafe',
    slug: 'test-cafe-a82f3c',
  };

  const mockMembership = {
    id: '550e8400-e29b-41d4-a716-446655440002',
    role: 'OWNER',
    status: 'ACTIVE',
  };

  const mockRegisterDto = {
    name: 'Test User',
    email: '  TEST@example.com  ',
    password: 'StrongPassword123!',
    businessName: 'Test Cafe',
  };

  const mockTransaction = {
    user: {
      create: jest.fn(),
    },
    tenant: {
      create: jest.fn(),
    },
    membership: {
      create: jest.fn(),
    },
  };

  const mockPrismaService = {
    user: {
      findUnique: jest.fn(),
    },
    $transaction: jest.fn(),
  };

  const mockPasswordService = {
    hashPassword: jest.fn(),
    verifyPassword: jest.fn(),
  };

  const createUniqueConstraintError = (index: string) => ({
    code: 'P2002',
    meta: {
      driverAdapterError: {
        cause: {
          constraint: {
            index,
          },
        },
      },
    },
  });

  beforeEach(async () => {
    jest.clearAllMocks();

    mockPasswordService.verifyPassword.mockResolvedValue(true);

    mockJwtAccessTokenService.issueAccessToken.mockResolvedValue(
      'mock-access-token',
    );

    mockPasswordService.hashPassword.mockResolvedValue('hashed-password');

    mockTransaction.user.create.mockResolvedValue(mockProfile);
    mockTransaction.tenant.create.mockResolvedValue(mockTenant);
    mockTransaction.membership.create.mockResolvedValue(mockMembership);

    mockPrismaService.$transaction.mockImplementation(
      async (callback: (tx: typeof mockTransaction) => Promise<unknown>) =>
        callback(mockTransaction),
    );

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        {
          provide: PrismaService,
          useValue: mockPrismaService,
        },
        {
          provide: PasswordService,
          useValue: mockPasswordService,
        },
        {
          provide: JwtAccessTokenService,
          useValue: mockJwtAccessTokenService,
        },
      ],
    }).compile();

    service = module.get<AuthService>(AuthService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('getCurrentUser', () => {
    it('should return the current user profile', async () => {
      mockPrismaService.user.findUnique.mockResolvedValue(mockProfile);

      await expect(service.getCurrentUser(mockUserId)).resolves.toEqual(
        mockProfile,
      );
    });

    it('should query Prisma using the provided user ID', async () => {
      mockPrismaService.user.findUnique.mockResolvedValue(mockProfile);

      await service.getCurrentUser(mockUserId);

      expect(mockPrismaService.user.findUnique).toHaveBeenCalledWith({
        where: { id: mockUserId },
        select: {
          id: true,
          email: true,
          name: true,
          createdAt: true,
          updatedAt: true,
        },
      });
    });

    it('should not return the password hash', async () => {
      mockPrismaService.user.findUnique.mockResolvedValue(mockProfile);

      const result = await service.getCurrentUser(mockUserId);

      expect(result).not.toHaveProperty('passwordHash');
    });

    it('should throw NotFoundException when the user does not exist', async () => {
      mockPrismaService.user.findUnique.mockResolvedValue(null);

      await expect(service.getCurrentUser(mockUserId)).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('register', () => {
    it('should hash the password before starting the transaction', async () => {
      await service.register(mockRegisterDto);

      expect(mockPasswordService.hashPassword).toHaveBeenCalledWith(
        mockRegisterDto.password,
      );

      expect(mockPrismaService.$transaction).toHaveBeenCalled();
    });

    it('should create the user, tenant and OWNER membership', async () => {
      const result = await service.register(mockRegisterDto);

      expect(mockTransaction.user.create).toHaveBeenCalledWith({
        data: {
          name: 'Test User',
          email: 'test@example.com',
          passwordHash: 'hashed-password',
        },
        select: {
          id: true,
          email: true,
          name: true,
          createdAt: true,
          updatedAt: true,
        },
      });

      expect(mockTransaction.tenant.create).toHaveBeenCalledWith({
        data: {
          name: 'Test Cafe',
          slug: expect.stringMatching(/^test-cafe-[a-f0-9]{6}$/),
        },
      });

      expect(mockTransaction.membership.create).toHaveBeenCalledWith({
        data: {
          userId: mockUserId,
          tenantId: mockTenantId,
          role: 'OWNER',
          status: 'ACTIVE',
        },
        select: {
          id: true,
          role: true,
          status: true,
        },
      });

      expect(result).toEqual({
        user: mockProfile,
        tenant: mockTenant,
        membership: mockMembership,
      });
    });

    it('should return a user without a password hash', async () => {
      const result = await service.register(mockRegisterDto);

      expect(result.user).not.toHaveProperty('passwordHash');
    });

    it('should throw ConflictException for a duplicate email', async () => {
      mockPrismaService.$transaction.mockRejectedValueOnce(
        createUniqueConstraintError('users_email_key'),
      );

      await expect(service.register(mockRegisterDto)).rejects.toThrow(
        ConflictException,
      );

      expect(mockPrismaService.$transaction).toHaveBeenCalledTimes(1);
    });

    it('should retry when the business slug already exists', async () => {
      mockPrismaService.$transaction
        .mockRejectedValueOnce(createUniqueConstraintError('tenants_slug_key'))
        .mockImplementationOnce(
          async (callback: (tx: typeof mockTransaction) => Promise<unknown>) =>
            callback(mockTransaction),
        );

      await service.register(mockRegisterDto);

      expect(mockPrismaService.$transaction).toHaveBeenCalledTimes(2);
    });

    it('should propagate an error when membership creation fails', async () => {
      const transactionError = new Error('Membership creation failed');

      mockTransaction.membership.create.mockRejectedValueOnce(transactionError);

      await expect(service.register(mockRegisterDto)).rejects.toThrow(
        'Membership creation failed',
      );

      expect(mockPrismaService.$transaction).toHaveBeenCalledTimes(1);
    });
  });

  describe('login', () => {
    const mockLoginDto: LoginDto = {
      email: '  TEST@example.com  ',
      password: 'StrongPassword123!',
    };

    const mockUserWithPassword = {
      ...mockProfile,
      passwordHash: 'stored-password-hash',
    };

    beforeEach(() => {
      mockPrismaService.user.findUnique.mockResolvedValue(
        mockUserWithPassword,
      );
    });

    it('should authenticate a user and return an access token', async () => {
      const result = await service.login(mockLoginDto);

      expect(result).toEqual({
        user: mockProfile,
        accessToken: 'mock-access-token',
      });
    });

    it('should normalize the email before querying the database', async () => {
      await service.login(mockLoginDto);

      expect(mockPrismaService.user.findUnique).toHaveBeenCalledWith({
        where: {
          email: 'test@example.com',
        },
        select: {
          id: true,
          email: true,
          name: true,
          passwordHash: true,
          createdAt: true,
          updatedAt: true,
        },
      });
    });

    it('should verify the supplied password against the stored hash', async () => {
      await service.login(mockLoginDto);

      expect(mockPasswordService.verifyPassword).toHaveBeenCalledWith(
        mockLoginDto.password,
        'stored-password-hash',
      );
    });

    it('should issue an access token after successful verification', async () => {
      await service.login(mockLoginDto);

      expect(
        mockJwtAccessTokenService.issueAccessToken,
      ).toHaveBeenCalledWith(mockUserId);
    });

    it('should reject an unknown email', async () => {
      mockPrismaService.user.findUnique.mockResolvedValue(null);

      await expect(service.login(mockLoginDto)).rejects.toThrow(
        UnauthorizedException,
      );

      expect(mockPasswordService.verifyPassword).not.toHaveBeenCalled();
      expect(
        mockJwtAccessTokenService.issueAccessToken,
      ).not.toHaveBeenCalled();
    });

    it('should reject an incorrect password', async () => {
      mockPasswordService.verifyPassword.mockResolvedValue(false);

      await expect(service.login(mockLoginDto)).rejects.toThrow(
        UnauthorizedException,
      );

      expect(
        mockJwtAccessTokenService.issueAccessToken,
      ).not.toHaveBeenCalled();
    });

    it('should reject accounts without a password hash', async () => {
      mockPrismaService.user.findUnique.mockResolvedValue({
        ...mockProfile,
        passwordHash: null,
      });

      await expect(service.login(mockLoginDto)).rejects.toThrow(
        UnauthorizedException,
      );

      expect(mockPasswordService.verifyPassword).not.toHaveBeenCalled();
    });

    it('should never return the password hash', async () => {
      const result = await service.login(mockLoginDto);

      expect(result.user).not.toHaveProperty('passwordHash');
    });
  });
});
