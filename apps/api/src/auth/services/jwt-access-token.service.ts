import { BadRequestException, Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { randomUUID } from 'node:crypto';

@Injectable()
export class JwtAccessTokenService {
  private readonly uuidRegex =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

  constructor(private readonly jwtService: JwtService) {}

  async issueAccessToken(userId: string): Promise<string> {
    if (!this.uuidRegex.test(userId)) {
      throw new BadRequestException('Invalid user ID');
    }

    return this.jwtService.signAsync({
      sub: userId,
      jti: randomUUID(),
    });
  }
}
