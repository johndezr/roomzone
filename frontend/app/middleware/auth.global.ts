/**
 * Middleware global de auth.
 *
 * - Si no hay user cargado: intenta `fetchMe()` (lee cookie del backend).
 * - Sin sesión + ruta protegida → /login.
 * - Con sesión + en /login → /reservar.
 * - Con sesión + `passwordChangedAt === null` + no en /cambiar-password-inicial → /cambiar-password-inicial.
 * - Con sesión + `passwordChangedAt !== null` + en /cambiar-password-inicial → /reservar (no permitir volver).
 */
const LOGIN_ROUTE = '/login';
const FIRST_LOGIN_ROUTE = '/cambiar-password-inicial';

export default defineNuxtRouteMiddleware(async (to) => {
  const auth = useAuth();

  if (!auth.user.value) {
    await auth.fetchMe();
  }

  const user = auth.user.value;
  const isAuthenticated = user !== null;
  const requiresPasswordChange = user?.passwordChangedAt === null;

  if (!isAuthenticated) {
    if (to.path !== LOGIN_ROUTE) {
      return navigateTo(LOGIN_ROUTE);
    }
    return;
  }

  // Autenticado, redirige según estado de contraseña inicial.
  if (requiresPasswordChange) {
    if (to.path !== FIRST_LOGIN_ROUTE) {
      return navigateTo(FIRST_LOGIN_ROUTE);
    }
    return;
  }

  // Autenticado y con contraseña ya cambiada — bloquea /login y /cambiar-password-inicial.
  if (to.path === LOGIN_ROUTE || to.path === FIRST_LOGIN_ROUTE) {
    return navigateTo('/reservar');
  }

  // Rutas /admin/* solo para admins.
  if (to.path.startsWith('/admin') && user.role !== 'ADMIN') {
    return navigateTo('/reservar');
  }
});
