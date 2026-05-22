/**
 * Configuración del dominio de reservas. Single source of truth del horario
 * operativo, las duraciones permitidas y la zona horaria — usada por los módulos
 * puros (slots, booking-validation) y por el BookingsService.
 */

/** Zona horaria fija de la sala. Observa horario de verano (UTC+0 / UTC+1). */
export const TIMEZONE = 'Atlantic/Canary';

export const OPENING_HOUR = 8; // 08:00
export const CLOSING_HOUR = 19; // 19:00
export const SLOT_MINUTES = 30;

export const ALLOWED_DURATIONS = [30, 60] as const;
export type AllowedDuration = (typeof ALLOWED_DURATIONS)[number];

/** Antelación máxima con la que se puede reservar. */
export const MAX_FUTURE_DAYS = 30;

/**
 * Cooldown: minutos que deben pasar entre dos reservas del mismo usuario.
 * Un hueco de exactamente este valor es válido.
 */
export const COOLDOWN_MINUTES = 120;

/** Número de slots de 30 min entre las 8:00 y las 19:00 → 22. */
export const SLOTS_PER_DAY = ((CLOSING_HOUR - OPENING_HOUR) * 60) / SLOT_MINUTES;
