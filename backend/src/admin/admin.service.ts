import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { EmailService } from '../email/email.service';
import { generatePassword } from '../auth/password-generator';
import { hashPassword } from '../auth/password-hasher';
import type { CreateUserDto } from './dto/create-user.dto';
import type { UpdateUserDto } from './dto/update-user.dto';

const USER_SELECT = {
  id: true,
  email: true,
  firstName: true,
  lastName: true,
  role: true,
  active: true,
  createdAt: true,
  passwordChangedAt: true,
} as const;

@Injectable()
export class AdminService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly email: EmailService,
  ) {}

  listUsers(includeInactive: boolean) {
    return this.prisma.user.findMany({
      where: includeInactive ? undefined : { active: true },
      orderBy: [{ firstName: 'asc' }, { lastName: 'asc' }],
      select: USER_SELECT,
    });
  }

  async createUser(dto: CreateUserDto) {
    const existing = await this.prisma.user.findUnique({
      where: { email: dto.email },
    });
    if (existing) {
      throw new ConflictException('Ya existe un usuario con ese email.');
    }

    const password = generatePassword();
    const passwordHash = await hashPassword(password);

    const user = await this.prisma.user.create({
      data: {
        email: dto.email,
        passwordHash,
        firstName: dto.firstName,
        lastName: dto.lastName,
        phone: dto.phone ?? null,
        role: dto.role,
        active: true,
        passwordChangedAt: null,
      },
      select: USER_SELECT,
    });

    await this.email.sendCredentials({
      to: user.email,
      firstName: user.firstName,
      password,
      subject: 'Bienvenido a Roomzone',
    });

    return user;
  }

  async getUser(id: string) {
    const user = await this.prisma.user.findUnique({ where: { id }, select: USER_SELECT });
    if (!user) throw new NotFoundException('Usuario no encontrado.');
    return user;
  }

  async updateUser(id: string, dto: UpdateUserDto) {
    const existing = await this.prisma.user.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('Usuario no encontrado.');

    if (dto.email && dto.email !== existing.email) {
      const dup = await this.prisma.user.findUnique({ where: { email: dto.email } });
      if (dup) throw new ConflictException('Ya existe un usuario con ese email.');
    }

    return this.prisma.user.update({
      where: { id },
      data: {
        ...(dto.email !== undefined && { email: dto.email }),
        ...(dto.firstName !== undefined && { firstName: dto.firstName }),
        ...(dto.lastName !== undefined && { lastName: dto.lastName }),
        ...(dto.phone !== undefined && { phone: dto.phone }),
        ...(dto.role !== undefined && { role: dto.role }),
      },
      select: USER_SELECT,
    });
  }

  async resetPassword(id: string) {
    const user = await this.prisma.user.findUnique({ where: { id }, select: { email: true, firstName: true } });
    if (!user) throw new NotFoundException('Usuario no encontrado.');

    const password = generatePassword();
    const passwordHash = await hashPassword(password);

    await this.prisma.user.update({
      where: { id },
      data: { passwordHash, passwordChangedAt: null },
    });

    await this.email.sendCredentials({
      to: user.email,
      firstName: user.firstName,
      password,
      subject: 'Tu contraseña ha sido reseteada',
    });

    return { message: `Nueva contraseña enviada a ${user.email}.` };
  }

  async deactivateUser(id: string, requestingAdminId: string) {
    if (id === requestingAdminId) {
      throw new BadRequestException('No puedes desactivar tu propia cuenta.');
    }
    const user = await this.prisma.user.findUnique({ where: { id } });
    if (!user) throw new NotFoundException('Usuario no encontrado.');

    const now = new Date();
    const [, deleted] = await this.prisma.$transaction([
      this.prisma.user.update({ where: { id }, data: { active: false } }),
      this.prisma.booking.deleteMany({ where: { userId: id, startsAt: { gt: now } } }),
    ]);

    return { deactivated: true, cancelledBookingsCount: deleted.count };
  }

  async activateUser(id: string) {
    const user = await this.prisma.user.findUnique({ where: { id } });
    if (!user) throw new NotFoundException('Usuario no encontrado.');
    await this.prisma.user.update({ where: { id }, data: { active: true } });
    return { activated: true };
  }
}
