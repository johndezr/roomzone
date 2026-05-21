const SESSION_COOKIE_NAME = 'roomzone_session';

/**
 * useApi — wrapper de $fetch con cookie de sesión automática y manejo de errores.
 *
 * Reglas:
 * - En cliente: incluye credenciales (cookie httpOnly del backend) automáticamente.
 * - En SSR: el server de Nuxt no reenvía cookies del browser al backend
 *   automáticamente — leemos el header `cookie` del request entrante y forwardeamos
 *   SOLO la sesión (filtramos el resto de cookies para no leakear analytics u otros).
 * - 401 → llama a useAuth().clear() y deja que el middleware redirija.
 * - Otros errores suben al caller para que cada llamada decida.
 */
export function useApi() {
  const config = useRuntimeConfig();
  const base = config.public.apiBaseUrl;

  const headers: Record<string, string> = {};
  if (import.meta.server) {
    const incoming = useRequestHeaders(['cookie']).cookie;
    const sessionCookie = extractSessionCookie(incoming);
    if (sessionCookie) {
      headers.cookie = `${SESSION_COOKIE_NAME}=${sessionCookie}`;
    }
  }

  const request = $fetch.create({
    baseURL: base,
    credentials: 'include',
    headers,
    onResponseError({ response }) {
      if (response.status === 401) {
        const auth = useAuth();
        auth.clear();
      }
    },
  });

  return { request };
}

function extractSessionCookie(cookieHeader: string | undefined): string | null {
  if (!cookieHeader) return null;
  for (const part of cookieHeader.split(';')) {
    const [name, ...rest] = part.trim().split('=');
    if (name === SESSION_COOKIE_NAME) {
      return rest.join('=');
    }
  }
  return null;
}
