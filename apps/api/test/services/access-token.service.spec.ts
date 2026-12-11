
import { UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { describe, expect, it, vi } from 'vitest';
import {
  AccessTokenPayload,
  AccessTokenService,
} from '../../src/auth/services/access-token.service.js';

describe('AccessTokenService', () => {
  const payload: AccessTokenPayload = {
    sub: 'user-123',
    membershipId: 'membership-123',
    tenantId: 'tenant-123',
    role: 'OWNER',
  };

  const jwtService = {
    signAsync: vi.fn(),
    verifyAsync: vi.fn(),
  };

  const service = new AccessTokenService(
    jwtService as unknown as JwtService,
  );

  it('should sign an access token', async () => {
    jwtService.signAsync.mockResolvedValue('signed.jwt.token');

    const result = await service.sign(payload);

    expect(result).toBe('signed.jwt.token');
    expect(jwtService.signAsync).toHaveBeenCalledWith(payload);
  });

  it('should verify a valid access token', async () => {
    jwtService.verifyAsync.mockResolvedValue(payload);

    const result = await service.verify('valid.jwt.token');

    expect(result).toEqual(payload);
  });

  it('should reject tokens with missing claims', async () => {
    jwtService.verifyAsync.mockResolvedValue({
      sub: 'user-123',
    });

    await expect(
      service.verify('invalid.jwt.token'),
    ).rejects.toThrow(UnauthorizedException);
  });

  it('should reject tokens with an invalid role', async () => {
    jwtService.verifyAsync.mockResolvedValue({
      ...payload,
      role: 'SUPER_ADMIN',
    });

    await expect(
      service.verify('invalid.jwt.token'),
    ).rejects.toThrow(UnauthorizedException);
  });

  it('should reject expired or invalid tokens', async () => {
    jwtService.verifyAsync.mockRejectedValue(
      new Error('Token expired'),
    );

    await expect(
      service.verify('expired.jwt.token'),
    ).rejects.toThrow('Invalid or expired access token');
  });
});
