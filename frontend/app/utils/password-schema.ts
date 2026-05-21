import * as z from 'zod';

/**
 * Zod schema para validar la nueva contraseña según la policy del backend
 * (`validatePasswordPolicy` en backend/src/auth/password-policy.ts).
 *
 * Reusable en cualquier form de cambio/seteo de contraseña — los mensajes coinciden
 * con los del backend para que la experiencia sea idéntica si la validación
 * salta en el client vs en el server.
 *
 * Si la policy backend cambia, actualizar ambos archivos.
 */
export const newPasswordSchema = z
  .string()
  .min(8, { message: 'La contraseña debe tener al menos 8 caracteres.' })
  .regex(/[a-zA-Z]/, { message: 'La contraseña debe incluir al menos una letra.' })
  .regex(/[0-9]/, { message: 'La contraseña debe incluir al menos un número.' });
