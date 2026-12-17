import { AuthenticatedRequest } from '../interfaces/authenticated-request.interface';
import { AccessTokenClaims } from '../interfaces/access-token-claims.interface';
import { extractCurrentUser } from './current-user.decorator';

describe('CurrentUser', () => {
  const claims: AccessTokenClaims = {
    sub: '550e8400-e29b-41d4-a716-446655440000',
    jti: '550e8400-e29b-41d4-a716-446655440001',
    iat: 1700000000,
    exp: 1700000900,
    iss: 'stamply-api',
    aud: 'stamply-web',
  };

  it('should return authenticated user claims from the request', () => {
    const request = {
      user: claims,
    } as AuthenticatedRequest;

    expect(extractCurrentUser(request)).toEqual(claims);
  });
});
