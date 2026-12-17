jest.mock('../prisma/prisma.service', () => ({
  PrismaService: class MockPrismaService { },
}));

import { Test, TestingModule } from '@nestjs/testing';
import { AuthController } from './auth.controller';
import { AuthService } from './services/auth.service';
import type { AccessTokenClaims } from './interfaces/access-token-claims.interface';
import { JwtAuthGuard } from './guards/jwt-auth.guard';
import { LoginDto } from './dto/login.dto';

describe('AuthController', () => {
  let controller: AuthController;

  const mockAuthService = {
    getCurrentUser: jest.fn(),
    register: jest.fn(),
    login: jest.fn(),
  };

  const mockUser: AccessTokenClaims = {
    sub: '550e8400-e29b-41d4-a716-446655440000',
    jti: '550e8400-e29b-41d4-a716-446655440001',
    iat: 1700000000,
    exp: 1700000900,
    iss: 'stamply-api',
    aud: 'stamply-web',
  };

  const mockProfile = {
    id: mockUser.sub,
    email: 'test@example.com',
    name: 'Test User',
    createdAt: new Date('2026-01-01T00:00:00.000Z'),
    updatedAt: new Date('2026-01-01T00:00:00.000Z'),
  };

  const mockRegisterDto = {
    name: 'Test User',
    email: 'test@example.com',
    password: 'SecurePassword123!',
    businessName: 'Test Cafe',
  };

  const mockRegistrationResult = {
    user: mockProfile,
    tenant: {
      id: '550e8400-e29b-41d4-a716-446655440002',
      name: 'Test Cafe',
      slug: 'test-cafe-abc123',
    },
    membership: {
      id: '550e8400-e29b-41d4-a716-446655440003',
      role: 'OWNER',
      status: 'ACTIVE',
    },
  };

  const mockLoginDto: LoginDto = {
    email: 'test@example.com',
    password: 'SecurePassword123!',
  };

  const mockLoginResult = {
    user: mockProfile,
    accessToken: 'mock-access-token',
  };

  beforeEach(async () => {
    jest.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      controllers: [AuthController],
      providers: [
        {
          provide: AuthService,
          useValue: mockAuthService,
        },
      ],
    })
      .overrideGuard(JwtAuthGuard)
      .useValue({ canActivate: jest.fn(() => true) })
      .compile();

    controller = module.get<AuthController>(AuthController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  describe('getCurrentUser', () => {
    it('should call AuthService with the authenticated user ID', async () => {
      mockAuthService.getCurrentUser.mockResolvedValue(mockProfile);

      await controller.getCurrentUser(mockUser);

      expect(mockAuthService.getCurrentUser).toHaveBeenCalledWith(mockUser.sub);
    });

    it('should return the current user profile', async () => {
      mockAuthService.getCurrentUser.mockResolvedValue(mockProfile);

      await expect(controller.getCurrentUser(mockUser)).resolves.toEqual(
        mockProfile,
      );
    });
  });

  describe('register', () => {
    it('should call AuthService with the registration DTO', async () => {
      mockAuthService.register.mockResolvedValue(mockRegistrationResult);

      await controller.register(mockRegisterDto);

      expect(mockAuthService.register).toHaveBeenCalledWith(mockRegisterDto);
    });

    it('should return the registration result', async () => {
      mockAuthService.register.mockResolvedValue(mockRegistrationResult);

      await expect(controller.register(mockRegisterDto)).resolves.toEqual(
        mockRegistrationResult,
      );
    });
  });

  describe('login', () => {
    it('should call AuthService with the login DTO', async () => {
      mockAuthService.login.mockResolvedValue(mockLoginResult);

      await controller.login(mockLoginDto);

      expect(mockAuthService.login).toHaveBeenCalledWith(mockLoginDto);
    });

    it('should return the authentication result', async () => {
      mockAuthService.login.mockResolvedValue(mockLoginResult);

      await expect(controller.login(mockLoginDto)).resolves.toEqual(
        mockLoginResult,
      );
    });

    it('should propagate authentication errors', async () => {
      mockAuthService.login.mockRejectedValue(
        new Error('Authentication failed'),
      );

      await expect(controller.login(mockLoginDto)).rejects.toThrow(
        'Authentication failed',
      );
    });
  });
});
