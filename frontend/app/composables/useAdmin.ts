export interface AdminUser {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  role: 'ADMIN' | 'USER';
  active: boolean;
  createdAt: string;
}

export interface CreateUserPayload {
  email: string;
  firstName: string;
  lastName: string;
  phone?: string;
  role: 'ADMIN' | 'USER';
}

export interface UpdateUserPayload {
  email?: string;
  firstName?: string;
  lastName?: string;
  phone?: string | null;
  role?: 'ADMIN' | 'USER';
}

export function useAdmin() {
  const { request } = useApi();

  function listUsers(includeInactive: boolean): Promise<AdminUser[]> {
    return request<AdminUser[]>('/admin/users', {
      query: { includeInactive: String(includeInactive) },
    });
  }

  function getUser(id: string): Promise<AdminUser> {
    return request<AdminUser>(`/admin/users/${id}` as '/admin/users');
  }

  function createUser(payload: CreateUserPayload): Promise<AdminUser> {
    return request<AdminUser>('/admin/users', { method: 'POST', body: payload });
  }

  function updateUser(id: string, payload: UpdateUserPayload): Promise<AdminUser> {
    return request<AdminUser>(`/admin/users/${id}` as '/admin/users', {
      method: 'PATCH',
      body: payload,
    });
  }

  function resetPassword(id: string): Promise<{ message: string }> {
    return request<{ message: string }>(
      `/admin/users/${id}/reset-password` as '/admin/users',
      { method: 'POST' },
    );
  }

  function deactivateUser(id: string): Promise<{ deactivated: boolean; cancelledBookingsCount: number }> {
    return request(`/admin/users/${id}/deactivate` as '/admin/users', { method: 'POST' });
  }

  function activateUser(id: string): Promise<{ activated: boolean }> {
    return request(`/admin/users/${id}/activate` as '/admin/users', { method: 'POST' });
  }

  function getClosures(month: string): Promise<{ date: string; type: 'weekend' | 'holiday' | 'custom' }[]> {
    return request('/admin/closures', { query: { month } });
  }

  function createClosure(date: string): Promise<{ date: string }> {
    return request('/admin/closures', { method: 'POST', body: { date } });
  }

  function deleteClosure(date: string): Promise<{ date: string }> {
    return request(`/admin/closures/${date}` as '/admin/closures', { method: 'DELETE' });
  }

  return {
    listUsers, getUser, createUser, updateUser, resetPassword,
    deactivateUser, activateUser,
    getClosures, createClosure, deleteClosure,
  };
}
