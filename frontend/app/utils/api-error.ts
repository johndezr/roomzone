/**
 * Forma común de errores del backend (NestJS ValidationPipe / HttpException).
 * Extraída para que páginas y composables no la redefinan.
 */
export interface ApiError {
  data?: { message?: string | string[]; code?: string; statusCode?: number };
  statusCode?: number;
}

/**
 * Convierte un error del backend en un string legible para el usuario.
 * Si el `message` viene como array (ValidationPipe), une con espacio.
 * Si no, usa el fallback.
 */
export function extractMessage(err: unknown, fallback: string): string {
  const msg = (err as ApiError).data?.message;
  if (Array.isArray(msg)) return msg.join(' ');
  return msg ?? fallback;
}
