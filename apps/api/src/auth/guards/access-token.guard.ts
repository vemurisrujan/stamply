
import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import type { Request } from 'express';
import { PrismaService } from '../../prisma/prisma.service.js';
import {
  AccessTokenPayload,
  AccessTokenService,
} from '../services/access-token.service.js';

export interface AuthenticatedRequest extends Request {
  user: AccessTokenPayload;
}

@Injectable()
export class AccessTokenGuard implements CanActivate {
  constructor(
    private readonly accessTokenService: AccessTokenService,
    private readonly prisma: PrismaService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context
      .switchToHttp()
      .getRequest<AuthenticatedRequest>();

    const authorization = request.headers.authorization;

    if (typeof authorization !== 'string') {
      throw new UnauthorizedException(
        'Bearer access token is required',
      );
    }

    const match = authorization.match(/^Bearer\s+(\S+)$/i);

    if (!match) {
      throw new UnauthorizedException(
        'Invalid authorization header',
      );
    }

    const tokenPayload = await this.accessTokenService.verify(match[1]);

    // Prisma UUID fields must contain valid UUID values.
    const uuidPattern =
      /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

    if (
      !uuidPattern.test(tokenPayload.sub) ||
      !uuidPattern.test(tokenPayload.membershipId) ||
      !uuidPattern.test(tokenPayload.tenantId)
    ) {
      throw new UnauthorizedException('Invalid access token');
    }

    const membership = await this.prisma.membership.findUnique({
      where: {
        id: tokenPayload.membershipId,
      },
      select: {
        id: true,
        userId: true,
        tenantId: true,
        role: true,
        status: true,
        user: {
          select: {
            isActive: true,
          },
        },
        tenant: {
          select: {
            isActive: true,
          },
        },
      },
    });

    if (
      !membership ||
      membership.userId !== tokenPayload.sub ||
      membership.tenantId !== tokenPayload.tenantId ||
      membership.status !== 'ACTIVE' ||
      !membership.user.isActive ||
      !membership.tenant.isActive
    ) {
      throw new UnauthorizedException(
        'Membership is invalid or inactive',
      );
    }

    // Always use the current database role, not the potentially stale JWT role.
    request.user = {
      ...tokenPayload,
      role: membership.role,
    };

    return true;
  }
}
