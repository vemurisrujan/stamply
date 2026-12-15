import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { Request } from 'express';
import { JwtAccessTokenService } from '../services/jwt-access-token.service';
import { AccessTokenClaims } from '../interfaces/access-token-claims.interface';

export interface AuthenticatedRequest extends Request {
  user: AccessTokenClaims;
}

@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(private readonly jwtAccessTokenService: JwtAccessTokenService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();

    const authorizationHeader = request.headers.authorization;

    if (!authorizationHeader) {
      throw new UnauthorizedException('Missing authorization header');
    }

    const parts = authorizationHeader.trim().split(/\s+/);

    if (
      parts.length !== 2 ||
      parts[0].toLowerCase() !== 'bearer' ||
      !parts[1]
    ) {
      throw new UnauthorizedException('Invalid authorization header');
    }

    const token = parts[1];
    request.user = await this.jwtAccessTokenService.verifyAccessToken(token);

    return true;
  }
}
