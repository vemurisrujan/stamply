import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { AuthenticatedRequest } from '../interfaces/authenticated-request.interface';
import { AccessTokenClaims } from '../interfaces/access-token-claims.interface';

export function extractCurrentUser(
  request: AuthenticatedRequest,
): AccessTokenClaims {
  return request.user;
}

export const CurrentUser = createParamDecorator(
  (_data: unknown, context: ExecutionContext): AccessTokenClaims => {
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();

    return extractCurrentUser(request);
  },
);
