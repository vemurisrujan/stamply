import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtModule } from '@nestjs/jwt';
import { PasswordService } from './services/password.service';
import { JwtAccessTokenService } from './services/jwt-access-token.service';
import { JwtAuthGuard } from './guards/jwt-auth.guard';

@Module({
  imports: [
    JwtModule.registerAsync({
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => ({
        secret: configService.getOrThrow<string>('jwt.secret'),
        signOptions: {
          algorithm: 'HS256',
          expiresIn: configService.getOrThrow<number>('jwt.accessTokenTtl'),
          issuer: configService.getOrThrow<string>('jwt.issuer'),
          audience: configService.getOrThrow<string>('jwt.audience'),
        },
        verifyOptions: {
          algorithms: ['HS256'],
          issuer: configService.getOrThrow<string>('jwt.issuer'),
          audience: configService.getOrThrow<string>('jwt.audience'),
        },
      }),
    }),
  ],
  providers: [PasswordService, JwtAccessTokenService, JwtAuthGuard],
  exports: [PasswordService, JwtModule, JwtAccessTokenService, JwtAuthGuard],
})
export class AuthModule {}
