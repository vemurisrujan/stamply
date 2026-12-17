import { randomUUID } from 'node:crypto';
import type { ConfigService } from '@nestjs/config';
import { AuthService } from '../../src/auth/services/auth.service';
import { PasswordService } from '../../src/auth/services/password.service';
import { PrismaService } from '../../src/prisma/prisma.service';
import { getTestDatabaseUrl } from './test-database.config';

describe('Auth registration transaction (integration)', () => {
  let prisma: PrismaService;

  beforeAll(async () => {
    const connectionString = getTestDatabaseUrl();

    const configService = {
      getOrThrow: () => connectionString,
    } as unknown as ConfigService;

    prisma = new PrismaService(configService);
    await prisma.$connect();
  });

  afterAll(async () => {
    if (prisma) {
      await prisma.$disconnect();
    }
  });

  it('rolls back user and tenant creation when membership creation fails', async () => {
    const uniqueId = randomUUID();
    const email = `rollback-${uniqueId}@example.com`;
    const businessName = `Rollback Test ${uniqueId}`;

    const prismaWithFailingMembership = prisma.$extends({
      query: {
        membership: {
          async create() {
            throw new Error('Simulated membership creation failure');
          },
        },
      },
    });

    const authService = new AuthService(
      prismaWithFailingMembership as unknown as PrismaService,
      new PasswordService(),
    );

    try {
      await expect(
        authService.register({
          name: 'Rollback Test Owner',
          email,
          password: 'TestPassword123!',
          businessName,
        }),
      ).rejects.toThrow('Simulated membership creation failure');

      const createdUser = await prisma.user.findUnique({
        where: { email },
      });

      const createdTenants = await prisma.tenant.findMany({
        where: { name: businessName },
      });

      expect(createdUser).toBeNull();
      expect(createdTenants).toHaveLength(0);
    } finally {
      const createdUser = await prisma.user.findUnique({
        where: { email },
        select: { id: true },
      });

      if (createdUser) {
        await prisma.membership.deleteMany({
          where: { userId: createdUser.id },
        });
      }

      await prisma.user.deleteMany({
        where: { email },
      });

      await prisma.tenant.deleteMany({
        where: { name: businessName },
      });
    }
  });
});
