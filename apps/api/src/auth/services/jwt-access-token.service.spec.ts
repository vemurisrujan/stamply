import { BadRequestException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Test, TestingModule } from '@nestjs/testing';
import { JwtAccessTokenService } from './jwt-access-token.service';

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
});
