
import {
  ConflictException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { PasswordService } from './password.service';
import { RegisterDto } from '../dto/register.dto';
import { generateBusinessSlug } from '../utils/generate-business-slug';
import { JwtAccessTokenService } from './jwt-access-token.service';
import { LoginDto } from '../dto/login.dto';

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly passwordService: PasswordService,
    private readonly jwtAccessTokenService: JwtAccessTokenService,
  ) { }

  async getCurrentUser(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: {
        id: userId,
      },
      select: {
        id: true,
        email: true,
        name: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    return user;
  }

  async login(loginDto: LoginDto) {
    const email = loginDto.email.trim().toLowerCase();

    const user = await this.prisma.user.findUnique({
      where: {
        email,
      },
      select: {
        id: true,
        email: true,
        name: true,
        passwordHash: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    if (!user || !user.passwordHash) {
      throw new UnauthorizedException('Invalid email or password');
    }

    const isPasswordValid = await this.passwordService.verifyPassword(
      loginDto.password,
      user.passwordHash,
    );

    if (!isPasswordValid) {
      throw new UnauthorizedException('Invalid email or password');
    }

    const accessToken =
      await this.jwtAccessTokenService.issueAccessToken(user.id);

    const { passwordHash: _, ...safeUser } = user;

    return {
      user: safeUser,
      accessToken,
    };
  }

  async register(registerDto: RegisterDto) {
    const email = registerDto.email.trim().toLowerCase();

    const passwordHash = await this.passwordService.hashPassword(
      registerDto.password,
    );

    const maxAttempts = 3;

    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      const slug = generateBusinessSlug(registerDto.businessName);

      try {
        return await this.prisma.$transaction(async (tx) => {
          const user = await tx.user.create({
            data: {
              name: registerDto.name.trim(),
              email,
              passwordHash,
            },
            select: {
              id: true,
              email: true,
              name: true,
              createdAt: true,
              updatedAt: true,
            },
          });

          const tenant = await tx.tenant.create({
            data: {
              name: registerDto.businessName.trim(),
              slug,
            },
          });

          const membership = await tx.membership.create({
            data: {
              userId: user.id,
              tenantId: tenant.id,
              role: 'OWNER',
              status: 'ACTIVE',
            },
            select: {
              id: true,
              role: true,
              status: true,
            },
          });

          return {
            user,
            tenant: {
              id: tenant.id,
              name: tenant.name,
              slug: tenant.slug,
            },
            membership,
          };
        });
      } catch (error: unknown) {
        const constraintName = this.getUniqueConstraintName(error);

        if (
          constraintName === 'tenants_slug_key' &&
          attempt < maxAttempts
        ) {
          continue;
        }

        if (constraintName === 'users_email_key') {
          throw new ConflictException(
            'An account with this email already exists',
          );
        }

        throw error;
      }
    }

    throw new ConflictException(
      'Unable to generate a unique business identifier',
    );
  }

  private getUniqueConstraintName(error: unknown): string | undefined {
    if (!this.isUniqueConstraintError(error)) {
      return undefined;
    }

    const driverAdapterError =
      error.meta?.driverAdapterError;

    if (
      typeof driverAdapterError !== 'object' ||
      driverAdapterError === null
    ) {
      return undefined;
    }

    const cause = (
      driverAdapterError as Record<string, unknown>
    ).cause;

    if (typeof cause !== 'object' || cause === null) {
      return undefined;
    }

    const constraint = (
      cause as Record<string, unknown>
    ).constraint;

    if (
      typeof constraint !== 'object' ||
      constraint === null
    ) {
      return undefined;
    }

    const index = (
      constraint as Record<string, unknown>
    ).index;

    return typeof index === 'string' ? index : undefined;
  }

  private isUniqueConstraintError(
    error: unknown,
  ): error is {
    code: string;
    meta?: {
      driverAdapterError?: unknown;
    };
  } {
    return (
      typeof error === 'object' &&
      error !== null &&
      'code' in error &&
      error.code === 'P2002'
    );
  }
}
