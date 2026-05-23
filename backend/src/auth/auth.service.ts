import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { PrismaService } from '../prisma/prisma.service';
import { hashPassword, verifyPassword } from './password-hasher';
import type { JwtPayload } from './jwt.strategy';

@Injectable()
export class AuthService {
  // Hash precomputado para protección anti timing attack: si el usuario no existe,
  // ejecutamos bcrypt.compare contra este hash dummy igualmente para que el response
  // tarde lo mismo que si el password fuese incorrecto. Sin esto, un atacante puede
  // distinguir "email no existe" vs "email existe, pwd mala" midiendo latencia.
  private readonly dummyHashPromise = hashPassword(
    'dummy-password-anti-timing-attack',
  );

  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
  ) {}

  async login(email: string, password: string) {
    const user = await this.prisma.user.findUnique({
      where: { email: email.toLowerCase() },
    });

    // Siempre ejecutar bcrypt — tanto en path feliz como en el de error — para tiempo constante.
    const hash = user?.passwordHash ?? (await this.dummyHashPromise);
    const passwordOk = await verifyPassword(password, hash);

    if (!passwordOk || !user) {
      throw new UnauthorizedException('Email o contraseña incorrectos');
    }
    if (!user.active) {
      throw new UnauthorizedException({
        message: 'Tu cuenta está desactivada. Contacta con el administrador.',
        code: 'ACCOUNT_DEACTIVATED',
      });
    }

    const payload: JwtPayload = {
      sub: user.id,
      email: user.email,
      role: user.role,
    };

    const token = await this.jwt.signAsync(payload);

    return {
      token,
      user: {
        id: user.id,
        email: user.email,
        role: user.role,
        firstName: user.firstName,
        lastName: user.lastName,
        phone: user.phone,
        passwordChangedAt: user.passwordChangedAt,
      },
    };
  }
}
