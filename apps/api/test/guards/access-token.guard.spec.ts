
import {
  ExecutionContext,
  UnauthorizedException,
} from '@nestjs/common';
import { PrismaService } from '../../src/prisma/prisma.service.js';
import { describe, expect, it, vi, beforeEach } from 'vitest';
import { AccessTokenGuard } from '../../src/auth/guards/access-token.guard.js';
import {
  AccessTokenPayload,
  AccessTokenService,
} from '../../src/auth/services/access-token.service.js';

describe('AccessTokenGuard', () => {
  const payload: AccessTokenPayload = {
    sub: '11111111-1111-4111-8111-111111111111',
    membershipId: '22222222-2222-4222-8222-222222222222',
    tenantId: '33333333-3333-4333-8333-333333333333',
    role: 'OWNER',
  };

  const activeMembership = {
    id: payload.membershipId,
    userId: payload.sub,
    tenantId: payload.tenantId,
    role: 'OWNER',
    status: 'ACTIVE',
    user: { isActive: true },
    tenant: { isActive: true },
  };

  const accessTokenService = {
    verify: vi.fn(),
  };

  const prisma = {
    membership: {
      findUnique: vi.fn(),
    },
  };

  const guard = new AccessTokenGuard(
    accessTokenService as unknown as AccessTokenService,
    prisma as unknown as PrismaService,
  );

  const createContext = (authorization?: string) => {
    const request: Record<string, unknown> = {
      headers: authorization
        ? { authorization }
        : {},
    };

    const context = {
      switchToHttp: () => ({
        getRequest: () => request,
      }),
    } as unknown as ExecutionContext;

    return { context, request };
  };

  beforeEach(() => {
    vi.clearAllMocks();
    accessTokenService.verify.mockResolvedValue(payload);
    prisma.membership.findUnique.mockResolvedValue(activeMembership);
  });

  it('should reject a missing authorization header', async () => {
    const { context } = createContext();

    await expect(
      guard.canActivate(context),
    ).rejects.toThrow(UnauthorizedException);

    expect(accessTokenService.verify).not.toHaveBeenCalled();
  });

  it('should reject a malformed authorization header', async () => {
    const { context } = createContext('Basic abc123');

    await expect(
      guard.canActivate(context),
    ).rejects.toThrow(UnauthorizedException);

    expect(accessTokenService.verify).not.toHaveBeenCalled();
  });

  it('should reject an invalid token', async () => {
    accessTokenService.verify.mockRejectedValue(
      new UnauthorizedException('Invalid access token'),
    );

    const { context } = createContext('Bearer invalid-token');

    await expect(
      guard.canActivate(context),
    ).rejects.toThrow(UnauthorizedException);

    expect(prisma.membership.findUnique).not.toHaveBeenCalled();
  });

  it('should reject invalid UUID claims', async () => {
    accessTokenService.verify.mockResolvedValue({
      ...payload,
      sub: 'not-a-uuid',
    });

    const { context } = createContext('Bearer valid-token');

    await expect(
      guard.canActivate(context),
    ).rejects.toThrow(UnauthorizedException);

    expect(prisma.membership.findUnique).not.toHaveBeenCalled();
  });

  it('should reject a missing membership', async () => {
    prisma.membership.findUnique.mockResolvedValue(null);

    const { context } = createContext('Bearer valid-token');

    await expect(
      guard.canActivate(context),
    ).rejects.toThrow(UnauthorizedException);
  });

  it('should reject a membership belonging to another user', async () => {
    prisma.membership.findUnique.mockResolvedValue({
      ...activeMembership,
      userId: '44444444-4444-4444-8444-444444444444',
    });

    const { context } = createContext('Bearer valid-token');

    await expect(
      guard.canActivate(context),
    ).rejects.toThrow(UnauthorizedException);
  });

  it('should reject a membership belonging to another tenant', async () => {
    prisma.membership.findUnique.mockResolvedValue({
      ...activeMembership,
      tenantId: '44444444-4444-4444-8444-444444444444',
    });

    const { context } = createContext('Bearer valid-token');

    await expect(
      guard.canActivate(context),
    ).rejects.toThrow(UnauthorizedException);
  });

  it('should reject suspended memberships', async () => {
    prisma.membership.findUnique.mockResolvedValue({
      ...activeMembership,
      status: 'SUSPENDED',
    });

    const { context } = createContext('Bearer valid-token');

    await expect(
      guard.canActivate(context),
    ).rejects.toThrow(UnauthorizedException);
  });

  it('should reject invited memberships', async () => {
    prisma.membership.findUnique.mockResolvedValue({
      ...activeMembership,
      status: 'INVITED',
    });

    const { context } = createContext('Bearer valid-token');

    await expect(
      guard.canActivate(context),
    ).rejects.toThrow(UnauthorizedException);
  });

  it('should reject inactive users', async () => {
    prisma.membership.findUnique.mockResolvedValue({
      ...activeMembership,
      user: { isActive: false },
    });

    const { context } = createContext('Bearer valid-token');

    await expect(
      guard.canActivate(context),
    ).rejects.toThrow(UnauthorizedException);
  });

  it('should reject inactive tenants', async () => {
    prisma.membership.findUnique.mockResolvedValue({
      ...activeMembership,
      tenant: { isActive: false },
    });

    const { context } = createContext('Bearer valid-token');

    await expect(
      guard.canActivate(context),
    ).rejects.toThrow(UnauthorizedException);
  });

  it('should allow an active membership and use its current database role', async () => {
    prisma.membership.findUnique.mockResolvedValue({
      ...activeMembership,
      role: 'STAFF',
    });

    const { context, request } = createContext('Bearer valid-token');

    const result = await guard.canActivate(context);

    expect(result).toBe(true);
    expect(request.user).toEqual({
      ...payload,
      role: 'STAFF',
    });

    expect(prisma.membership.findUnique).toHaveBeenCalledWith({
      where: {
        id: payload.membershipId,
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
  });
});
