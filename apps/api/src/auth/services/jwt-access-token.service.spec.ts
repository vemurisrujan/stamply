jest.mock('../../prisma/prisma.service', () => ({
  PrismaService: class MockPrismaService {},
}));

import { BadRequestException, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Test, TestingModule } from '@nestjs/testing';
import { JwtAccessTokenService } from './jwt-access-token.service';
import { ConfigModule } from '@nestjs/config';
import { AuthModule } from '../auth.module';

describe('JwtAccessTokenService', () => {
  let service: JwtAccessTokenService;
  let jwtService: JwtService;

  const userId = '550e8400-e29b-41d4-a716-446655440000';

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        JwtAccessTokenService,
        {
          provide: JwtService,
          useValue: {
            signAsync: jest.fn().mockResolvedValue('signed-test-token'),
            verifyAsync: jest.fn(),
          },
        },
      ],
    }).compile();

    service = module.get<JwtAccessTokenService>(JwtAccessTokenService);
    jwtService = module.get<JwtService>(JwtService);
  });

  it('should issue an access token for a valid UUID', async () => {
    await expect(service.issueAccessToken(userId)).resolves.toBe(
      'signed-test-token',
    );

    expect(jwtService.signAsync).toHaveBeenCalledWith(
      expect.objectContaining({
        sub: userId,
        jti: expect.any(String),
      }),
    );
  });

  it('should generate a unique token ID for each issuance', async () => {
    await service.issueAccessToken(userId);
    await service.issueAccessToken(userId);

    const firstCall = jest.mocked(jwtService.signAsync).mock.calls[0][0];
    const secondCall = jest.mocked(jwtService.signAsync).mock.calls[1][0];

    expect((firstCall as { jti: string }).jti).not.toBe(
      (secondCall as { jti: string }).jti,
    );
  });

  it('should reject an invalid user ID', async () => {
    await expect(service.issueAccessToken('invalid-user-id')).rejects.toThrow(
      BadRequestException,
    );

    expect(jwtService.signAsync).not.toHaveBeenCalled();
  });

  it('should verify a valid access token', async () => {
    const payload = {
      sub: userId,
      jti: '550e8400-e29b-41d4-a716-446655440001',
      iat: 1700000000,
      exp: 1900000000,
      iss: 'stamply-api-test',
      aud: 'stamply-web-test',
    };

    jest.mocked(jwtService.verifyAsync).mockResolvedValue(payload);

    await expect(
      service.verifyAccessToken('valid-test-token'),
    ).resolves.toEqual(payload);

    expect(jwtService.verifyAsync).toHaveBeenCalledWith('valid-test-token');
  });

  it('should reject an invalid token', async () => {
    jest
      .mocked(jwtService.verifyAsync)
      .mockRejectedValue(new Error('Invalid signature'));

    await expect(service.verifyAccessToken('invalid-token')).rejects.toThrow(
      UnauthorizedException,
    );
  });

  it('should reject tokens with invalid claims', async () => {
    jest.mocked(jwtService.verifyAsync).mockResolvedValue({
      sub: 'invalid-user-id',
    });

    await expect(
      service.verifyAccessToken('invalid-claims-token'),
    ).rejects.toThrow(UnauthorizedException);
  });

  it('should reject an empty audience', async () => {
    jest.mocked(jwtService.verifyAsync).mockResolvedValue({
      sub: userId,
      jti: '550e8400-e29b-41d4-a716-446655440001',
      iat: 1700000000,
      exp: 1900000000,
      iss: 'stamply-api-test',
      aud: '',
    });

    await expect(
      service.verifyAccessToken('invalid-audience-token'),
    ).rejects.toThrow(UnauthorizedException);
  });

  it('should reject an invalid expiry claim', async () => {
    jest.mocked(jwtService.verifyAsync).mockResolvedValue({
      sub: userId,
      jti: '550e8400-e29b-41d4-a716-446655440001',
      iat: 1900000000,
      exp: 1700000000,
      iss: 'stamply-api-test',
      aud: 'stamply-web-test',
    });

    await expect(
      service.verifyAccessToken('invalid-expiry-token'),
    ).rejects.toThrow(UnauthorizedException);
  });

  describe('JwtAccessTokenService integration', () => {
    let module: TestingModule;
    let service: JwtAccessTokenService;

    const userId = '550e8400-e29b-41d4-a716-446655440000';

    beforeEach(async () => {
      module = await Test.createTestingModule({
        imports: [
          ConfigModule.forRoot({
            ignoreEnvFile: true,
            isGlobal: true,
            load: [
              () => ({
                jwt: {
                  secret: 'a'.repeat(64),
                  accessTokenTtl: 900,
                  issuer: 'stamply-api-test',
                  audience: 'stamply-web-test',
                },
              }),
            ],
          }),
          AuthModule,
        ],
      }).compile();

      service = module.get<JwtAccessTokenService>(JwtAccessTokenService);
    });

    afterEach(async () => {
      await module.close();
    });

    it('should issue and verify a real access token', async () => {
      const token = await service.issueAccessToken(userId);

      const payload = await service.verifyAccessToken(token);

      expect(payload.sub).toBe(userId);
      expect(payload.jti).toMatch(
        /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i,
      );
      expect(payload.iss).toBe('stamply-api-test');
      expect(payload.aud).toBe('stamply-web-test');
      expect(payload.exp - payload.iat).toBe(900);
    });

    it('should reject an expired access token', async () => {
      const jwtService = module.get<JwtService>(JwtService);

      const expiredToken = await jwtService.signAsync(
        {
          sub: userId,
          jti: '550e8400-e29b-41d4-a716-446655440001',
        },
        {
          expiresIn: -1,
        },
      );

      await expect(service.verifyAccessToken(expiredToken)).rejects.toThrow(
        UnauthorizedException,
      );
    });

    it('should reject non-string subject and token ID claims', async () => {
      jest.mocked(jwtService.verifyAsync).mockResolvedValue({
        sub: 123,
        jti: {},
        iat: 1700000000,
        exp: 1900000000,
        iss: 'stamply-api-test',
        aud: 'stamply-web-test',
      });

      await expect(
        service.verifyAccessToken('invalid-claim-types-token'),
      ).rejects.toThrow(UnauthorizedException);
    });
  });
});
