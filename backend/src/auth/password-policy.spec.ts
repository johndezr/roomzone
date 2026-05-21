import { validatePasswordPolicy } from './password-policy';

describe('passwordPolicy.validate', () => {
  it('acepta una contraseña que cumple longitud + letra + número', () => {
    const result = validatePasswordPolicy('SecurePwd1');
    expect(result.ok).toBe(true);
  });

  it('rechaza contraseñas de menos de 8 caracteres', () => {
    const result = validatePasswordPolicy('Pwd1');
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.errors).toContain(
        'La contraseña debe tener al menos 8 caracteres.',
      );
    }
  });

  it('rechaza contraseñas sin ninguna letra', () => {
    const result = validatePasswordPolicy('12345678');
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.errors).toContain(
        'La contraseña debe incluir al menos una letra.',
      );
    }
  });

  it('rechaza contraseñas sin ningún número', () => {
    const result = validatePasswordPolicy('NoNumbers');
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.errors).toContain(
        'La contraseña debe incluir al menos un número.',
      );
    }
  });

  it('acumula múltiples errores en un solo result', () => {
    const result = validatePasswordPolicy('abc');
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.errors).toHaveLength(2);
      expect(result.errors).toEqual(
        expect.arrayContaining([
          'La contraseña debe tener al menos 8 caracteres.',
          'La contraseña debe incluir al menos un número.',
        ]),
      );
    }
  });

  it('rechaza el string vacío con todos los errores aplicables', () => {
    const result = validatePasswordPolicy('');
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.errors).toHaveLength(3);
    }
  });
});
