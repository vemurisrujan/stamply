
import {
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';

export type MembershipRole =
  | 'OWNER'
  | 'ADMIN'
  | 'MANAGER'
  | 'STAFF';

export interface AccessTokenPayload {
  sub: string;
  membershipId: string;
  tenantId: string;
  role: MembershipRole;
}

const VALID_ROLES: MembershipRole[] = [
  'OWNER',
  'ADMIN',
  'MANAGER',
  'STAFF',
];

@Injectable()
export class AccessTokenService {
  constructor(private readonly jwtService: JwtService) {}

  async sign(payload: AccessTokenPayload): Promise<string> {
    return this.jwtService.signAsync(payload);
  }

  async verify(token: string): Promise<AccessTokenPayload> {
    try {
      const payload =
        await this.jwtService.verifyAsync<Record<string, unknown>>(token);

      const isValid =
        typeof payload.sub === 'string' &&
        payload.sub.length > 0 &&
        typeof payload.membershipId === 'string' &&
        payload.membershipId.length > 0 &&
        typeof payload.tenantId === 'string' &&
        payload.tenantId.length > 0 &&
        typeof payload.role === 'string' &&
        VALID_ROLES.includes(payload.role as MembershipRole);

      if (!isValid) {
        throw new UnauthorizedException('Invalid access token');
      }

      return payload as unknown as AccessTokenPayload;
    } catch {
      throw new UnauthorizedException(
        'Invalid or expired access token',
      );
    }
  }
}
