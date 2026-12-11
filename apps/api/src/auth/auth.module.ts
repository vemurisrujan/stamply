
import { Module } from '@nestjs/common';
import { JwtModule, type JwtSignOptions } from '@nestjs/jwt';
import { PrismaModule } from '../prisma/prisma.module.js';
import { AuthService } from './auth.service.js';
import { AuthController } from './auth.controller.js';
import { PasswordService } from './services/password.service.js';
import { AccessTokenService } from './services/access-token.service.js';
import { AccessTokenGuard } from './guards/access-token.guard.js';

@Module({
  imports: [
    PrismaModule,
    JwtModule.register({
      secret: process.env.JWT_ACCESS_SECRET,
      signOptions: {
        expiresIn: process.env
          .JWT_ACCESS_EXPIRES_IN as JwtSignOptions['expiresIn'],
      },
    }),
  ],
  controllers: [AuthController],
  providers: [
    AuthService,
    PasswordService,
    AccessTokenService,
    AccessTokenGuard,
  ],
  exports: [
    AuthService,
    PasswordService,
    AccessTokenService,
    AccessTokenGuard,
  ],
})
export class AuthModule {}
