
import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { JwtService } from '@nestjs/jwt';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { beforeEach, vi } from 'vitest';

import { AppModule } from '../src/app.module.js';
import { PrismaService } from '../src/prisma/prisma.service.js';

describe('Authentication (e2e)', () => {
  let app: INestApplication<App>;
  let jwtService: JwtService;

  const payload = {
    sub: '11111111-1111-4111-8111-111111111111',
    membershipId: '22222222-2222-4222-8222-222222222222',
    tenantId: '33333333-3333-4333-8333-333333333333',
    role: 'OWNER' as const,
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

  const prismaMock = {
    membership: {
      findUnique: vi.fn(),
    },
  };

  beforeAll(async () => {
    const moduleFixture: TestingModule =
      await Test.createTestingModule({
        imports: [AppModule],
      })
        .overrideProvider(PrismaService)
        .useValue(prismaMock)
        .compile();

    app = moduleFixture.createNestApplication();
    await app.init();

    jwtService = app.get(JwtService);
  });

  beforeEach(() => {
    prismaMock.membership.findUnique.mockReset();
    prismaMock.membership.findUnique.mockResolvedValue(
      activeMembership,
    );
  });

  afterAll(async () => {
    await app.close();
  });

  it('should reject requests without an access token', async () => {
    await request(app.getHttpServer())
      .get('/api/v1/auth/me')
      .expect(401);

    expect(prismaMock.membership.findUnique).not.toHaveBeenCalled();
  });

  it('should reject malformed authorization headers', async () => {
    await request(app.getHttpServer())
      .get('/api/v1/auth/me')
      .set('Authorization', 'Basic invalid-token')
      .expect(401);
  });

  it('should reject tokens signed with an incorrect secret', async () => {
    const invalidToken = await jwtService.signAsync(payload, {
      secret: 'incorrect-test-signing-secret',
    });

    await request(app.getHttpServer())
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${invalidToken}`)
      .expect(401);

    expect(prismaMock.membership.findUnique).not.toHaveBeenCalled();
  });

  it('should reject a valid token when membership does not exist', async () => {
    prismaMock.membership.findUnique.mockResolvedValue(null);

    const validToken = await jwtService.signAsync(payload);

    await request(app.getHttpServer())
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${validToken}`)
      .expect(401);
  });

  it('should reject a valid token when membership is suspended', async () => {
    prismaMock.membership.findUnique.mockResolvedValue({
      ...activeMembership,
      status: 'SUSPENDED',
    });

    const validToken = await jwtService.signAsync(payload);

    await request(app.getHttpServer())
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${validToken}`)
      .expect(401);
  });

  it('should return authenticated context for an active membership', async () => {
    const validToken = await jwtService.signAsync(payload);

    const response = await request(app.getHttpServer())
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${validToken}`)
      .expect(200);

    expect(response.body).toEqual({
      success: true,
      message: 'Authenticated user context retrieved successfully',
      data: {
        userId: payload.sub,
        membershipId: payload.membershipId,
        tenantId: payload.tenantId,
        role: 'OWNER',
      },
    });
  });

  it('should use the current database role instead of the JWT role', async () => {
    prismaMock.membership.findUnique.mockResolvedValue({
      ...activeMembership,
      role: 'STAFF',
    });

    const validToken = await jwtService.signAsync(payload);

    const response = await request(app.getHttpServer())
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${validToken}`)
      .expect(200);

    expect(response.body.data.role).toBe('STAFF');
  });
});
