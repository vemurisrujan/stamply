import { Request } from 'express';
import { AccessTokenClaims } from './access-token-claims.interface';

export interface AuthenticatedRequest extends Request {
  user: AccessTokenClaims;
}
