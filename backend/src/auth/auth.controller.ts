import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Post,
  Res,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Response } from 'express';
import { AuthService } from './auth.service';
import { LoginDto } from './dto/login.dto';
import { Public } from '../common/decorators/public.decorator';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { AllowFirstLogin } from '../common/decorators/allow-first-login.decorator';
import { SESSION_COOKIE_NAME } from './jwt.strategy';
import {
  SESSION_DURATION_MS,
  isProduction,
  sessionCookieOptions,
} from './session-config';
import type { AuthenticatedUser } from './authenticated-user.type';

@Controller('auth')
export class AuthController {
  constructor(
    private readonly auth: AuthService,
    private readonly config: ConfigService,
  ) {}

  @Public()
  @Post('login')
  @HttpCode(HttpStatus.OK)
  async login(
    @Body() dto: LoginDto,
    @Res({ passthrough: true }) res: Response,
  ) {
    const { token, user } = await this.auth.login(dto.email, dto.password);

    res.cookie(SESSION_COOKIE_NAME, token, {
      ...sessionCookieOptions(isProduction(this.config)),
      maxAge: SESSION_DURATION_MS,
    });

    return { user };
  }

  @AllowFirstLogin()
  @Post('logout')
  @HttpCode(HttpStatus.OK)
  logout(@Res({ passthrough: true }) res: Response) {
    res.clearCookie(
      SESSION_COOKIE_NAME,
      sessionCookieOptions(isProduction(this.config)),
    );
    return { ok: true };
  }

  @AllowFirstLogin()
  @Get('me')
  me(@CurrentUser() user: AuthenticatedUser) {
    return { user };
  }
}
