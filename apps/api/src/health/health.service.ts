
import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';

@Injectable()
export class HealthService {
  constructor(private readonly prisma: PrismaService) {}

  async getDatabaseHealth() {
    await this.prisma.$queryRaw`SELECT 1`;

    return {
      success: true,
      database: 'connected',
      message: 'PostgreSQL connection successful',
    };
  }

  getHello(): string {
    return 'Hello World!';
  }
}
