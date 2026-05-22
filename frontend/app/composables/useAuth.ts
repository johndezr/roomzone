interface AuthUser {
  id: string;
  email: string;
  role: 'ADMIN' | 'USER';
  firstName: string;
  lastName: string;
  phone: string | null;
  passwordChangedAt: string | null;
}

/**
 * useAuth — estado del usuario logueado + acciones de login/logout/fetchMe.
 *
 * El estado se persiste como `useState` (compartido entre componentes SSR + cliente).
 * El usuario real vive en la cookie httpOnly del backend; aquí solo cacheamos sus datos.
 *
 * Todas las llamadas a la API pasan por `useApi().request` para mantener el manejo
 * uniforme de credentials y errores (401 → clear) en toda la app.
 */
export function useAuth() {
  const user = useState<AuthUser | null>('auth:user', () => null);
  const { request } = useApi();

  async function fetchMe(): Promise<AuthUser | null> {
    try {
      const res = await request<{ user: AuthUser }>('/auth/me');
      user.value = res.user;
      return res.user;
    } catch {
      // 401 esperado cuando no hay sesión; otros errores también limpian (no podemos
      // distinguir aquí sin más metadata, mejora pendiente — ver CHANGELOG known issues).
      user.value = null;
      return null;
    }
  }

  async function login(email: string, password: string): Promise<AuthUser> {
    const res = await request<{ user: AuthUser }>('/auth/login', {
      method: 'POST',
      body: { email, password },
    });
    user.value = res.user;
    return res.user;
  }

  async function logout(redirectTo = '/login'): Promise<void> {
    try {
      await request('/auth/logout', { method: 'POST' });
    } finally {
      user.value = null;
      await navigateTo(redirectTo);
    }
  }

  function clear() {
    user.value = null;
  }

  /**
   * Refresca el estado local del user con campos parciales (tras PATCH /me, password
   * change, etc.) sin volver a hacer fetch. El backend ya devuelve el user actualizado.
   */
  function setUser(updated: AuthUser) {
    user.value = updated;
  }

  return {
    user,
    isAuthenticated: computed(() => user.value !== null),
    isAdmin: computed(() => user.value?.role === 'ADMIN'),
    fetchMe,
    login,
    logout,
    clear,
    setUser,
  };
}
