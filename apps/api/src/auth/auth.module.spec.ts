jest.mock('../prisma/prisma.service', () => ({
  PrismaService: class MockPrismaService {},
}));

import { ConfigModule } from '@nestjs/config';
import { Test, TestingModule } from '@nestjs/testing';
import { AuthModule } from './auth.module';
import { PasswordService } from './services/password.service';
import { JwtService } from '@nestjs/jwt';
import { JwtAccessTokenService } from './services/jwt-access-token.service';

describe('AuthModule', () => {
  let module: TestingModule;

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
  });

  afterEach(async () => {
    if (module) {
      await module.close();
    }
  });

  it('should compile successfully', () => {
    expect(module).toBeDefined();
  });

  it('should provide PasswordService', () => {
    const passwordService = module.get<PasswordService>(PasswordService);

    expect(passwordService).toBeInstanceOf(PasswordService);
  });

  it('should provide JwtService', () => {
    const jwtService = module.get<JwtService>(JwtService);

    expect(jwtService).toBeInstanceOf(JwtService);
  });

  describe('JWT configuration', () => {
    it('should sign tokens using HS256', async () => {
      const jwtService = module.get<JwtService>(JwtService);

      const token = await jwtService.signAsync({
        sub: 'test-user-id',
      });

      const [header] = token.split('.');
      const decodedHeader = JSON.parse(
        Buffer.from(header, 'base64url').toString('utf8'),
      );

      expect(decodedHeader.alg).toBe('HS256');
    });

    it('should include the configured issuer and audience', async () => {
      const jwtService = module.get<JwtService>(JwtService);

      const token = await jwtService.signAsync({
        sub: 'test-user-id',
      });

      const payload = await jwtService.verifyAsync(token);

      expect(payload.iss).toBe('stamply-api-test');
      expect(payload.aud).toBe('stamply-web-test');
    });

    it('should expire tokens after 900 seconds', async () => {
      const jwtService = module.get<JwtService>(JwtService);

      const token = await jwtService.signAsync({
        sub: 'test-user-id',
      });

      const payload = await jwtService.verifyAsync(token);

      expect(payload.exp - payload.iat).toBe(900);
    });

    it('should reject a token with an incorrect audience', async () => {
      const jwtService = module.get<JwtService>(JwtService);

      const token = await jwtService.signAsync(
        {
          sub: 'test-user-id',
        },
        {
          audience: 'incorrect-audience',
        },
      );

      await expect(jwtService.verifyAsync(token)).rejects.toThrow(
        'jwt audience invalid',
      );
    });
  });

  it('should provide JwtAccessTokenService', () => {
    const accessTokenService = module.get<JwtAccessTokenService>(
      JwtAccessTokenService,
    );

    expect(accessTokenService).toBeInstanceOf(JwtAccessTokenService);
  });

  it('should reject a token signed with an incorrect secret', async () => {
    const jwtService = module.get<JwtService>(JwtService);

    const token = await jwtService.signAsync(
      { sub: 'test-user-id' },
      { secret: 'b'.repeat(64) },
    );

    await expect(jwtService.verifyAsync(token)).rejects.toThrow();
  });

  it('should reject a token with an incorrect issuer', async () => {
    const jwtService = module.get<JwtService>(JwtService);

    const token = await jwtService.signAsync(
      { sub: 'test-user-id' },
      { issuer: 'incorrect-issuer' },
    );

    await expect(jwtService.verifyAsync(token)).rejects.toThrow(
      'jwt issuer invalid',
    );
  });

  it('should reject a token signed with an unsupported algorithm', async () => {
    const jwtService = module.get<JwtService>(JwtService);

    const token = await jwtService.signAsync(
      { sub: 'test-user-id' },
      { algorithm: 'HS384' },
    );

    await expect(jwtService.verifyAsync(token)).rejects.toThrow();
  });
});
