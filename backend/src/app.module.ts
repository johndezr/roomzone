import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import { PrismaModule } from './prisma/prisma.module';
import { HealthModule } from './health/health.module';
import { AuthModule } from './auth/auth.module';
import { MeModule } from './me/me.module';
import { BookingsModule } from './bookings/bookings.module';
import { JwtAuthGuard } from './auth/jwt-auth.guard';
import { FirstLoginGuard } from './auth/first-login.guard';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    PrismaModule,
    AuthModule,
    MeModule,
    BookingsModule,
    HealthModule,
  ],
  providers: [
    // Orden importante: JwtAuthGuard primero (popula req.user), luego FirstLoginGuard
    // (que necesita req.user para decidir si bloquear).
    {
      provide: APP_GUARD,
      useClass: JwtAuthGuard,
    },
    {
      provide: APP_GUARD,
      useClass: FirstLoginGuard,
    },
  ],
})
export class AppModule {}
