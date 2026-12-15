import { ExecutionContext, UnauthorizedException } from '@nestjs/common';
import { JwtAccessTokenService } from '../services/jwt-access-token.service';
import { AccessTokenClaims } from '../interfaces/access-token-claims.interface';
import { JwtAuthGuard } from './jwt-auth.guard';

describe('JwtAuthGuard', () => {
  let guard: JwtAuthGuard;
  let jwtAccessTokenService: jest.Mocked<JwtAccessTokenService>;

  const claims: AccessTokenClaims = {
    sub: '550e8400-e29b-41d4-a716-446655440000',
    jti: '550e8400-e29b-41d4-a716-446655440001',
    iat: 1700000000,
    exp: 1900000000,
    iss: 'stamply-api-test',
    aud: 'stamply-web-test',
  };

  const createExecutionContext = (
    authorization?: string,
  ): {
    context: ExecutionContext;
    request: { headers: { authorization?: string }; user?: AccessTokenClaims };
  } => {
    const request: {
      headers: { authorization?: string };
      user?: AccessTokenClaims;
    } = {
      headers: {},
    };

    if (authorization !== undefined) {
      request.headers.authorization = authorization;
    }

    const context = {
      switchToHttp: () => ({
        getRequest: () => request,
      }),
    } as ExecutionContext;

    return { context, request };
  };

  beforeEach(() => {
    jwtAccessTokenService = {
      verifyAccessToken: jest.fn(),
    } as unknown as jest.Mocked<JwtAccessTokenService>;

    guard = new JwtAuthGuard(jwtAccessTokenService);
  });

  it('should reject a missing authorization header', async () => {
    const { context } = createExecutionContext();

    await expect(guard.canActivate(context)).rejects.toThrow(
      UnauthorizedException,
    );

    expect(jwtAccessTokenService.verifyAccessToken).not.toHaveBeenCalled();
  });

  it('should reject an invalid authorization scheme', async () => {
    const { context } = createExecutionContext('Basic abc123');

    await expect(guard.canActivate(context)).rejects.toThrow(
      UnauthorizedException,
    );
  });

  it('should reject a missing Bearer token', async () => {
    const { context } = createExecutionContext('Bearer');

    await expect(guard.canActivate(context)).rejects.toThrow(
      UnauthorizedException,
    );
  });

  it('should reject extra authorization components', async () => {
    const { context } = createExecutionContext('Bearer token extra');

    await expect(guard.canActivate(context)).rejects.toThrow(
      UnauthorizedException,
    );
  });

  it('should reject an invalid access token', async () => {
    jwtAccessTokenService.verifyAccessToken.mockRejectedValue(
      new UnauthorizedException(),
    );

    const { context } = createExecutionContext('Bearer invalid-token');

    await expect(guard.canActivate(context)).rejects.toThrow(
      UnauthorizedException,
    );
  });

  it('should attach verified claims and allow access', async () => {
    jwtAccessTokenService.verifyAccessToken.mockResolvedValue(claims);

    const { context, request } = createExecutionContext('Bearer valid-token');

    await expect(guard.canActivate(context)).resolves.toBe(true);

    expect(jwtAccessTokenService.verifyAccessToken).toHaveBeenCalledWith(
      'valid-token',
    );
    expect(request.user).toEqual(claims);
  });

  it('should accept multiple spaces in the Bearer header', async () => {
    jwtAccessTokenService.verifyAccessToken.mockResolvedValue(claims);

    const { context } = createExecutionContext('Bearer   valid-token');

    await expect(guard.canActivate(context)).resolves.toBe(true);
  });

  it('should accept a lowercase bearer scheme', async () => {
    jwtAccessTokenService.verifyAccessToken.mockResolvedValue(claims);

    const { context } = createExecutionContext('bearer valid-token');

    await expect(guard.canActivate(context)).resolves.toBe(true);

    expect(jwtAccessTokenService.verifyAccessToken).toHaveBeenCalledWith(
      'valid-token',
    );
  });
});
