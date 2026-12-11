
import { Injectable } from '@nestjs/common';
import {
  randomBytes,
  scrypt,
  timingSafeEqual,
} from 'node:crypto';

const SCRYPT_CONFIG = {
  N: 32768,
  r: 8,
  p: 1,
  maxmem: 64 * 1024 * 1024,
};

const SALT_LENGTH = 16;
const KEY_LENGTH = 64;
const HASH_VERSION = 'v1';
const MAX_PASSWORD_BYTES = 1024;

@Injectable()
export class PasswordService {
  private deriveKey(
    password: string,
    salt: Buffer,
  ): Promise<Buffer> {
    return new Promise((resolve, reject) => {
      scrypt(
        password,
        salt,
        KEY_LENGTH,
        SCRYPT_CONFIG,
        (error, derivedKey) => {
          if (error) {
            reject(error);
            return;
          }

          resolve(derivedKey);
        },
      );
    });
  }

  private validatePassword(password: string): void {
    if (
      typeof password !== 'string' ||
      password.length === 0 ||
      Buffer.byteLength(password, 'utf8') > MAX_PASSWORD_BYTES
    ) {
      throw new Error('Invalid password input');
    }
  }

  async hashPassword(password: string): Promise<string> {
    this.validatePassword(password);

    const salt = randomBytes(SALT_LENGTH);
    const derivedKey = await this.deriveKey(password, salt);

    const parameters = `N=${SCRYPT_CONFIG.N},r=${SCRYPT_CONFIG.r},p=${SCRYPT_CONFIG.p}`;

    return [
      'scrypt',
      HASH_VERSION,
      parameters,
      salt.toString('base64url'),
      derivedKey.toString('base64url'),
    ].join('$');
  }

  async verifyPassword(
    password: string,
    storedHash: string,
  ): Promise<boolean> {
    if (
      typeof password !== 'string' ||
      typeof storedHash !== 'string' ||
      password.length === 0 ||
      Buffer.byteLength(password, 'utf8') > MAX_PASSWORD_BYTES
    ) {
      return false;
    }

    try {
      const parts = storedHash.split('$');

      if (parts.length !== 5) {
        return false;
      }

      const [
        algorithm,
        version,
        parameters,
        saltEncoded,
        hashEncoded,
      ] = parts;

      const expectedParameters =
        `N=${SCRYPT_CONFIG.N},r=${SCRYPT_CONFIG.r},p=${SCRYPT_CONFIG.p}`;

      if (
        algorithm !== 'scrypt' ||
        version !== HASH_VERSION ||
        parameters !== expectedParameters ||
        !/^[A-Za-z0-9_-]+$/.test(saltEncoded) ||
        !/^[A-Za-z0-9_-]+$/.test(hashEncoded)
      ) {
        return false;
      }

      const salt = Buffer.from(saltEncoded, 'base64url');
      const originalHash = Buffer.from(hashEncoded, 'base64url');

      if (
        salt.length !== SALT_LENGTH ||
        originalHash.length !== KEY_LENGTH
      ) {
        return false;
      }

      const derivedKey = await this.deriveKey(password, salt);

      return timingSafeEqual(originalHash, derivedKey);
    } catch {
      return false;
    }
  }
}
