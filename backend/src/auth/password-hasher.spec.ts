import { hashPassword, verifyPassword } from './password-hasher';

describe('passwordHasher', () => {
  describe('hashPassword', () => {
    it('returns a string different from the input', async () => {
      const hash = await hashPassword('correct horse battery staple');
      expect(hash).not.toBe('correct horse battery staple');
      expect(typeof hash).toBe('string');
    });

    it('returns a bcrypt hash (starts with $2)', async () => {
      const hash = await hashPassword('any-password');
      expect(hash).toMatch(/^\$2[aby]\$10\$/);
    });

    it('returns a different hash each time for the same input (salt)', async () => {
      const a = await hashPassword('same-password');
      const b = await hashPassword('same-password');
      expect(a).not.toBe(b);
    });
  });

  describe('verifyPassword', () => {
    it('returns true when the password matches the hash', async () => {
      const hash = await hashPassword('correct-password');
      expect(await verifyPassword('correct-password', hash)).toBe(true);
    });

    it('returns false when the password does not match', async () => {
      const hash = await hashPassword('correct-password');
      expect(await verifyPassword('wrong-password', hash)).toBe(false);
    });

    it('returns false on an invalid hash string', async () => {
      expect(await verifyPassword('any-password', 'not-a-hash')).toBe(false);
    });
  });
});
