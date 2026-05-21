import { BadRequestException, Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { PrismaService } from '../prisma/prisma.service';
import { hashPassword, verifyPassword } from '../auth/password-hasher';
import { validatePasswordPolicy } from '../auth/password-policy';
import type { JwtPayload } from '../auth/jwt.strategy';
import type { AuthenticatedUser } from '../auth/authenticated-user.type';

/**
 * Encapsula la lógica de negocio del módulo Me — el controller queda thin
 * (validar DTO, llamar al service, manejar cookie).
 *
 * Patrón consistente con AuthService (features 02-03).
 */
@Injectable()
export class MeService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
  ) {}

  async updateProfile(
    userId: string,
    data: { firstName: string; lastName: string; phone: string | null },
  ) {
    return this.prisma.user.update({
      where: { id: userId },
      data,
    });
  }

  /**
   * Cambio de contraseña sin verificar la actual (solo para first-login).
   * El caller debe garantizar que el usuario está en first-login antes de invocar.
   */
  async changeInitialPassword(
    user: AuthenticatedUser,
    newPassword: string,
    confirmPassword: string,
  ) {
    return this.applyPasswordChange(user, newPassword, confirmPassword);
  }

  /**
   * Cambio de contraseña verificando primero la actual con bcrypt.
   */
  async changePassword(
    user: AuthenticatedUser,
    currentPassword: string,
    newPassword: string,
    confirmPassword: string,
  ) {
    const current = await this.prisma.user.findUniqueOrThrow({
      where: { id: user.id },
      select: { passwordHash: true },
    });

    const ok = await verifyPassword(currentPassword, current.passwordHash);
    if (!ok) {
      throw new BadRequestException('La contraseña actual no es correcta.');
    }

    return this.applyPasswordChange(user, newPassword, confirmPassword);
  }

  /**
   * Lógica común: valida match, valida policy, hashea, actualiza, firma JWT.
   * Devuelve user actualizado y nuevo token (el controller decide setear la cookie).
   */
  private async applyPasswordChange(
    user: AuthenticatedUser,
    newPassword: string,
    confirmPassword: string,
  ) {
    if (newPassword !== confirmPassword) {
      throw new BadRequestException('Las contraseñas no coinciden.');
    }

    const policy = validatePasswordPolicy(newPassword);
    if (!policy.ok) {
      throw new BadRequestException(policy.errors.join(' '));
    }

    const passwordHash = await hashPassword(newPassword);
    const updated = await this.prisma.user.update({
      where: { id: user.id },
      data: {
        passwordHash,
        passwordChangedAt: new Date(),
      },
    });

    const payload: JwtPayload = {
      sub: updated.id,
      email: updated.email,
      role: updated.role,
    };
    const token = await this.jwt.signAsync(payload);

    return { user: updated, token };
  }
}
