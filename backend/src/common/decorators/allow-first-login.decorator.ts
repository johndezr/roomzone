import { SetMetadata } from '@nestjs/common';

export const ALLOW_FIRST_LOGIN_KEY = 'allowFirstLogin';

/**
 * Marca un endpoint como accesible aunque el usuario tenga `passwordChangedAt === null`
 * (es decir, esté en el flujo de "primer login forzado a cambiar contraseña").
 *
 * Endpoints típicos: GET /auth/me, POST /auth/logout, POST /me/password/initial.
 * Cualquier otro endpoint protegido devolverá 403 con code FIRST_LOGIN_REQUIRED.
 */
export const AllowFirstLogin = () => SetMetadata(ALLOW_FIRST_LOGIN_KEY, true);
