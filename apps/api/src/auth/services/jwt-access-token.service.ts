import {
  BadRequestException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { randomUUID } from 'node:crypto';
import { AccessTokenClaims } from '../interfaces/access-token-claims.interface';

@Injectable()
export class JwtAccessTokenService {
  private readonly uuidRegex =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

  constructor(private readonly jwtService: JwtService) {}

  async issueAccessToken(userId: string): Promise<string> {
    if (!this.uuidRegex.test(userId)) {
      throw new BadRequestException('Invalid user ID');
    }

    return this.jwtService.signAsync({
      sub: userId,
      jti: randomUUID(),
    });
  }

  async verifyAccessToken(token: string): Promise<AccessTokenClaims> {
    try {
      const payload =
        await this.jwtService.verifyAsync<AccessTokenClaims>(token);

      const validAudience =
        typeof payload?.aud === 'string'
          ? payload.aud.length > 0
          : Array.isArray(payload?.aud) &&
            payload.aud.length > 0 &&
            payload.aud.every(
              (value) => typeof value === 'string' && value.length > 0,
            );

      if (
        !payload ||
        typeof payload !== 'object' ||
        typeof payload.sub !== 'string' ||
        !this.uuidRegex.test(payload.sub) ||
        typeof payload.jti !== 'string' ||
        !this.uuidRegex.test(payload.jti) ||
        !Number.isInteger(payload.iat) ||
        !Number.isInteger(payload.exp) ||
        payload.exp <= payload.iat ||
        typeof payload.iss !== 'string' ||
        payload.iss.length === 0 ||
        !validAudience
      ) {
        throw new UnauthorizedException('Invalid access token claims');
      }

      return payload;
    } catch {
      throw new UnauthorizedException('Invalid or expired access token');
    }
  }
}
