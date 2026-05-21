import type { CookieOptions } from 'express';
import type { ConfigService } from '@nestjs/config';

/**
 * Single source of truth para la duración de la sesión.
 * El JWT y la cookie deben durar lo mismo — si divergen, sesiones rotas.
 */
export const SESSION_DURATION_SECONDS = 24 * 60 * 60; // 24h
export const SESSION_DURATION_MS = SESSION_DURATION_SECONDS * 1000;
export const SESSION_DURATION_JWT = `${SESSION_DURATION_SECONDS}s`;

/**
 * Opciones compartidas de la session cookie — usadas al setearla (login,
 * password-change) y al limpiarla (logout). Si divergen, browser puede no
 * borrar la cookie correctamente.
 */
export function sessionCookieOptions(isProduction: boolean): CookieOptions {
  return {
    httpOnly: true,
    sameSite: 'lax',
    secure: isProduction,
    path: '/',
  };
}

/**
 * Helper compartido para evitar duplicar `config.get('NODE_ENV') === 'production'`
 * en cada controller que setea cookies.
 */
export function isProduction(config: ConfigService): boolean {
  return config.get<string>('NODE_ENV') === 'production';
}
