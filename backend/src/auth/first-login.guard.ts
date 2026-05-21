import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { IS_PUBLIC_KEY } from '../common/decorators/public.decorator';
import { ALLOW_FIRST_LOGIN_KEY } from '../common/decorators/allow-first-login.decorator';
import type { AuthenticatedUser } from './authenticated-user.type';

/**
 * Bloquea cualquier request del usuario en estado "primer login" (passwordChangedAt === null)
 * salvo a endpoints marcados con `@Public()` o `@AllowFirstLogin()`.
 *
 * Se registra como APP_GUARD DESPUÉS de JwtAuthGuard, así garantizamos que `req.user`
 * ya está poblado cuando este guard corre.
 */
@Injectable()
export class FirstLoginGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (isPublic) {
      return true;
    }

    const allowsFirstLogin = this.reflector.getAllAndOverride<boolean>(
      ALLOW_FIRST_LOGIN_KEY,
      [context.getHandler(), context.getClass()],
    );
    if (allowsFirstLogin) {
      return true;
    }

    const user = context
      .switchToHttp()
      .getRequest<{ user?: AuthenticatedUser }>().user;
    if (user && user.passwordChangedAt === null) {
      throw new ForbiddenException({
        message: 'Debes cambiar tu contraseña antes de continuar.',
        code: 'FIRST_LOGIN_REQUIRED',
      });
    }

    return true;
  }
}
