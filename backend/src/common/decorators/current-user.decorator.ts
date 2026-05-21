import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import type { Request } from 'express';
import type { AuthenticatedUser } from '../../auth/authenticated-user.type';

interface RequestWithUser extends Request {
  user?: AuthenticatedUser;
}

/**
 * Inyecta el usuario autenticado (output de JwtStrategy.validate).
 * Reemplaza el pattern `@Req() req: Request` + `req.user` (que es `any` por defecto).
 */
export const CurrentUser = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): AuthenticatedUser => {
    const req = ctx.switchToHttp().getRequest<RequestWithUser>();
    return req.user as AuthenticatedUser;
  },
);
