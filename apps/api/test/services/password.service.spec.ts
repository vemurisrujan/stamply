
import { PasswordService } from '../../src/auth/services/password.service.js';

describe('PasswordService', () => {
  let service: PasswordService;

  beforeEach(() => {
    service = new PasswordService();
  });

  describe('hashPassword', () => {
    it('should generate a password hash', async () => {
      const hash = await service.hashPassword('StamplyTest@123');

      expect(hash).toContain('scrypt$v1$');
      expect(hash).not.toBe('StamplyTest@123');
    });

    it('should generate different hashes for the same password', async () => {
      const password = 'StamplyTest@123';

      const hash1 = await service.hashPassword(password);
      const hash2 = await service.hashPassword(password);

      expect(hash1).not.toBe(hash2);
    });

    it('should reject an empty password', async () => {
      await expect(service.hashPassword('')).rejects.toThrow(
        'Invalid password input',
      );
    });
  });

  describe('verifyPassword', () => {
    it('should accept the correct password', async () => {
      const password = 'StamplyTest@123';
      const hash = await service.hashPassword(password);

      await expect(
        service.verifyPassword(password, hash),
      ).resolves.toBe(true);
    });

    it('should reject an incorrect password', async () => {
      const hash = await service.hashPassword('StamplyTest@123');

      await expect(
        service.verifyPassword('WrongPassword@123', hash),
      ).resolves.toBe(false);
    });

    it('should reject a malformed hash', async () => {
      await expect(
        service.verifyPassword('StamplyTest@123', 'invalid-hash'),
      ).resolves.toBe(false);
    });

    it('should reject an empty password', async () => {
      await expect(
        service.verifyPassword('', 'invalid-hash'),
      ).resolves.toBe(false);
    });
  });
});
