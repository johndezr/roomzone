import type { Role } from '@prisma/client';

/**
 * Forma del `req.user` tras pasar por JwtStrategy.validate.
 * Source of truth para tipado de `@CurrentUser()` en controllers.
 */
export interface AuthenticatedUser {
  id: string;
  email: string;
  role: Role;
  active: boolean;
  firstName: string;
  lastName: string;
  phone: string | null;
  passwordChangedAt: Date | null;
}
