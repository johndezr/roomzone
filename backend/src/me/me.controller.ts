import {
  BadRequestException,
  Body,
  Controller,
  HttpCode,
  HttpStatus,
  Patch,
  Post,
  Res,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Response } from 'express';
import type { Role } from '@prisma/client';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { AllowFirstLogin } from '../common/decorators/allow-first-login.decorator';
import { SESSION_COOKIE_NAME } from '../auth/jwt.strategy';
import {
  SESSION_DURATION_MS,
  isProduction,
  sessionCookieOptions,
} from '../auth/session-config';
import type { AuthenticatedUser } from '../auth/authenticated-user.type';
import { MeService } from './me.service';
import { InitialPasswordChangeDto } from './dto/initial-password-change.dto';
import { UpdateMeDto } from './dto/update-me.dto';
import { PasswordChangeDto } from './dto/password-change.dto';

interface SerializableUser {
  id: string;
  email: string;
  role: Role;
  firstName: string;
  lastName: string;
  phone: string | null;
  passwordChangedAt: Date | null;
}

function serialize(user: SerializableUser) {
  return {
    id: user.id,
    email: user.email,
    role: user.role,
    firstName: user.firstName,
    lastName: user.lastName,
    phone: user.phone,
    passwordChangedAt: user.passwordChangedAt,
  };
}

@Controller('me')
export class MeController {
  constructor(
    private readonly me: MeService,
    private readonly config: ConfigService,
  ) {}

  private setSessionCookie(res: Response, token: string) {
    res.cookie(SESSION_COOKIE_NAME, token, {
      ...sessionCookieOptions(isProduction(this.config)),
      maxAge: SESSION_DURATION_MS,
    });
  }

  @Patch()
  async updateMe(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: UpdateMeDto,
  ) {
    const updated = await this.me.updateProfile(user.id, {
      firstName: dto.firstName,
      lastName: dto.lastName,
      phone: dto.phone ?? null,
    });
    return { user: serialize(updated) };
  }

  @AllowFirstLogin()
  @Post('password/initial')
  @HttpCode(HttpStatus.OK)
  async initialPasswordChange(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: InitialPasswordChangeDto,
    @Res({ passthrough: true }) res: Response,
  ) {
    if (user.passwordChangedAt !== null) {
      throw new BadRequestException(
        'Tu contraseña ya fue cambiada. Usa el endpoint de cambio de contraseña habitual.',
      );
    }
    const { user: updated, token } = await this.me.changeInitialPassword(
      user,
      dto.newPassword,
      dto.confirmPassword,
    );
    this.setSessionCookie(res, token);
    return { user: serialize(updated) };
  }

  @Post('password')
  @HttpCode(HttpStatus.OK)
  async passwordChange(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: PasswordChangeDto,
    @Res({ passthrough: true }) res: Response,
  ) {
    const { user: updated, token } = await this.me.changePassword(
      user,
      dto.currentPassword,
      dto.newPassword,
      dto.confirmPassword,
    );
    this.setSessionCookie(res, token);
    return { user: serialize(updated) };
  }
}
