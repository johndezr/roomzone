import { generatePassword } from './password-generator';

describe('passwordGenerator.generate', () => {
  it('returns a 12-character string', () => {
    expect(generatePassword()).toHaveLength(12);
  });

  it('returns a different string on consecutive calls (randomness)', () => {
    const samples = new Set(
      Array.from({ length: 20 }, () => generatePassword()),
    );
    expect(samples.size).toBe(20);
  });

  it('contains at least one lowercase letter', () => {
    for (let i = 0; i < 50; i++) {
      expect(generatePassword()).toMatch(/[a-z]/);
    }
  });

  it('contains at least one uppercase letter', () => {
    for (let i = 0; i < 50; i++) {
      expect(generatePassword()).toMatch(/[A-Z]/);
    }
  });

  it('contains at least one digit', () => {
    for (let i = 0; i < 50; i++) {
      expect(generatePassword()).toMatch(/[2-9]/);
    }
  });

  it('contains at least one symbol from the allowed set', () => {
    for (let i = 0; i < 50; i++) {
      expect(generatePassword()).toMatch(/[!@#$%&*?]/);
    }
  });

  it('never includes visually ambiguous characters (0, O, 1, l, I)', () => {
    for (let i = 0; i < 100; i++) {
      expect(generatePassword()).not.toMatch(/[0O1lI]/);
    }
  });
});
