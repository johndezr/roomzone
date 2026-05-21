export const MIN_PASSWORD_LENGTH = 8;

export type PasswordPolicyResult =
  | { ok: true }
  | { ok: false; errors: string[] };

/**
 * Valida la política de contraseña del MVP:
 * - Mínimo 8 caracteres.
 * - Al menos una letra.
 * - Al menos un número.
 *
 * Acumula todos los errores aplicables (no se corta al primer fallo).
 * Reutilizada en feature 03 (cambio inicial) y feature 04 (cambio en perfil).
 */
export function validatePasswordPolicy(pwd: string): PasswordPolicyResult {
  const errors: string[] = [];

  if (pwd.length < MIN_PASSWORD_LENGTH) {
    errors.push(
      `La contraseña debe tener al menos ${MIN_PASSWORD_LENGTH} caracteres.`,
    );
  }
  if (!/[a-zA-Z]/.test(pwd)) {
    errors.push('La contraseña debe incluir al menos una letra.');
  }
  if (!/[0-9]/.test(pwd)) {
    errors.push('La contraseña debe incluir al menos un número.');
  }

  if (errors.length > 0) {
    return { ok: false, errors };
  }
  return { ok: true };
}
