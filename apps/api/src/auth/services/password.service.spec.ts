
import { PasswordService } from './password.service';

describe('PasswordService', () => {
  let service: PasswordService;

  beforeEach(() => {
    service = new PasswordService();
  });

  describe('hashPassword', () => {
    it('should generate an Argon2id password hash', async () => {
      const hash = await service.hashPassword('Stamply-test-password');

      expect(hash).toBeDefined();
      expect(hash).not.toBe('Stamply-test-password');
      expect(hash).toMatch(/^\$argon2id\$/);
    });

    it('should generate different hashes for the same password', async () => {
      const password = 'Stamply-test-password';

      const firstHash = await service.hashPassword(password);
      const secondHash = await service.hashPassword(password);

      expect(firstHash).not.toBe(secondHash);
    });
  });

  describe('verifyPassword', () => {
    it('should return true for the correct password', async () => {
      const password = 'Stamply-test-password';
      const hash = await service.hashPassword(password);

      await expect(service.verifyPassword(password, hash)).resolves.toBe(
        true,
      );
    });

    it('should return false for an incorrect password', async () => {
      const hash = await service.hashPassword('Stamply-test-password');

      await expect(
        service.verifyPassword('Wrong-password', hash),
      ).resolves.toBe(false);
    });

    it('should reject a malformed password hash', async () => {
      await expect(
        service.verifyPassword('Some-password', 'invalid-hash'),
      ).rejects.toThrow();
    });
  });
});
