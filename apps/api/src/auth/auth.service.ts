
import { randomBytes } from 'node:crypto';
import { ConflictException, Injectable, UnauthorizedException, } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { PasswordService } from './services/password.service.js';
import { RegisterDto } from './dto/register.dto.js';
import { LoginDto } from './dto/login.dto.js';

@Injectable()
export class AuthService {
  private readonly dummyPasswordHash: Promise<string>;
  constructor(
    private readonly prisma: PrismaService,
    private readonly passwordService: PasswordService,
  ) {
    this.dummyPasswordHash = this.passwordService.hashPassword(
      randomBytes(32).toString('hex'),
    );
  }

  async register(dto: RegisterDto) {
    const email = dto.email.trim().toLowerCase();

    const passwordHash = await this.passwordService.hashPassword(
      dto.password,
    );

    try {
      const user = await this.prisma.user.create({
        data: {
          email,
          passwordHash,
          firstName: dto.firstName.trim(),
          lastName: dto.lastName?.trim() || null,
        },
        select: {
          id: true,
          email: true,
          firstName: true,
          lastName: true,
          isActive: true,
          createdAt: true,
        },
      });

      return {
        success: true,
        message: 'Account registered successfully',
        data: user,
      };
    } catch (error: unknown) {
      if (
        typeof error === 'object' &&
        error !== null &&
        'code' in error &&
        error.code === 'P2002'
      ) {
        throw new ConflictException(
          'An account with this email already exists',
        );
      }

      throw error;
    }
  }

  async login(dto: LoginDto) {
    const email = dto.email.trim().toLowerCase();

    const user = await this.prisma.user.findUnique({
      where: { email },
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        isActive: true,
        createdAt: true,
        passwordHash: true,
      },
    });

    // Perform password verification even when the account does not exist.
    // This reduces timing differences that could reveal registered emails.
    const passwordHash =
      user?.passwordHash ?? (await this.dummyPasswordHash);

    const isPasswordValid = await this.passwordService.verifyPassword(
      dto.password,
      passwordHash,
    );

    if (!user || !isPasswordValid || !user.isActive) {
      throw new UnauthorizedException('Invalid email or password');
    }

    return {
      success: true,
      message: 'Credentials verified successfully',
      data: {
        id: user.id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        isActive: user.isActive,
        createdAt: user.createdAt,
      },
    };
  }
}
