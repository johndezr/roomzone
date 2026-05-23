import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { addDays, addMinutes, format, parseISO, subDays } from 'date-fns';
import { es } from 'date-fns/locale';
import { formatInTimeZone, fromZonedTime } from 'date-fns-tz';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { TIMEZONE } from './booking-config';
import { generateSlots } from './slots';
import { validateBooking, type BookingError } from './booking-validation';
import { HolidaysService } from './holidays.service';

/** Returns true when `err` is a Postgres exclusion constraint violation (sqlstate 23P01). */
function isExclusionViolation(err: unknown): boolean {
  if (
    err instanceof Prisma.PrismaClientKnownRequestError ||
    err instanceof Prisma.PrismaClientUnknownRequestError
  ) {
    return err.message.includes('23P01') || err.message.includes('Booking_no_overlap');
  }
  return false;
}

const ERROR_MESSAGES: Record<Exclude<BookingError, 'CooldownActivo'>, string> = {
  SlotEnPasado: 'No puedes reservar un horario que ya ha pasado.',
  FueraDeHorario:
    'El horario seleccionado está fuera del horario de la sala (L-V, 08:00–19:00).',
  DiaCerrado: 'El coworking está cerrado ese día.',
  SlotOcupado: 'Ese horario ya está reservado.',
  MasDe30DiasEnFuturo:
    'Solo puedes reservar con un máximo de 30 días de antelación.',
};

/** Mensaje de cooldown, nombrando la reserva propia que bloquea la propuesta. */
function cooldownMessage(blocking: { startsAt: Date }): string {
  const dia = formatInTimeZone(blocking.startsAt, TIMEZONE, "EEEE d 'de' MMMM", {
    locale: es,
  });
  const hora = formatInTimeZone(blocking.startsAt, TIMEZONE, 'HH:mm');
  return `Tu reserva del ${dia} a las ${hora} está dentro de tu ventana de cooldown.`;
}

@Injectable()
export class BookingsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly holidays: HolidaysService,
  ) {}

  async getDay(date: string, userId: string) {
    const now = new Date();
    const isHoliday = this.holidays.isHoliday(date);
    const isCustomClosure = await this.isCustomClosure(date);
    const bookings = await this.fetchDayBookings(date);
    const result = generateSlots({ date, bookings, userId, isHoliday, isCustomClosure, now });
    return { date, ...result };
  }

  async create(userId: string, startsAtIso: string, duration: number) {
    const now = new Date();
    const startsAt = new Date(startsAtIso);
    const endsAt = addMinutes(startsAt, duration);
    const date = formatInTimeZone(startsAt, TIMEZONE, 'yyyy-MM-dd');
    const isHoliday = this.holidays.isHoliday(date);
    const isCustomClosure = await this.isCustomClosure(date);

    // Pre-transaction validation (cheap, no lock needed).
    const preCheck = validateBooking({
      proposal: { startsAt, durationMinutes: duration },
      dayBookings: await this.fetchDayBookings(date),
      userId,
      isHoliday: isHoliday || isCustomClosure,
      now,
    });
    if (!preCheck.ok) {
      this.throwValidationError(preCheck.error, preCheck);
    }

    try {
      return await this.prisma.$transaction(async (tx) => {
        // Pessimistic lock: block any concurrent booking that overlaps.
        const locked = await tx.$queryRaw<{ id: string; startsAt: Date; endsAt: Date; userId: string }[]>`
          SELECT id, "startsAt", "endsAt", "userId"
          FROM "Booking"
          WHERE "startsAt" < ${endsAt} AND "endsAt" > ${startsAt}
          FOR UPDATE
        `;

        // Re-validate with freshly locked data.
        const reCheck = validateBooking({
          proposal: { startsAt, durationMinutes: duration },
          dayBookings: locked.map((b) => ({
            startsAt: b.startsAt,
            endsAt: b.endsAt,
            userId: b.userId,
          })),
          userId,
          isHoliday: isHoliday || isCustomClosure,
          now,
        });
        if (!reCheck.ok) {
          this.throwValidationError(reCheck.error, reCheck);
        }

        return tx.booking.create({ data: { userId, startsAt, endsAt } });
      });
    } catch (err) {
      // Exclusion constraint violation: another transaction won the race at DB level.
      if (isExclusionViolation(err)) {
        throw new ConflictException({
          message: 'El slot acaba de ser reservado por otro usuario.',
          code: 'SLOT_TAKEN',
        });
      }
      // Re-throw NestJS HTTP exceptions (from throwValidationError).
      throw err;
    }
  }

  private throwValidationError(
    error: string,
    result: { error: string; cooldownBooking?: { startsAt: Date } },
  ): never {
    if (error === 'CooldownActivo') {
      throw new BadRequestException({
        message: cooldownMessage(result.cooldownBooking as { startsAt: Date }),
        code: 'COOLDOWN_ACTIVE',
      });
    }
    const message = ERROR_MESSAGES[error as Exclude<import('./booking-validation').BookingError, 'CooldownActivo'>];
    if (error === 'SlotOcupado') {
      // Inside the transaction this means a concurrent booking just won the race.
      throw new ConflictException({
        message: 'El slot acaba de ser reservado por otro usuario.',
        code: 'SLOT_TAKEN',
      });
    }
    throw new BadRequestException(message);
  }

  /** Reservas del usuario: futuras (asc) y de los últimos 7 días (desc). */
  async listMine(userId: string) {
    const now = new Date();
    const [upcoming, past] = await Promise.all([
      this.prisma.booking.findMany({
        where: { userId, startsAt: { gt: now } },
        orderBy: { startsAt: 'asc' },
        select: { id: true, startsAt: true, endsAt: true },
      }),
      this.prisma.booking.findMany({
        where: { userId, startsAt: { lte: now, gte: subDays(now, 7) } },
        orderBy: { startsAt: 'desc' },
        select: { id: true, startsAt: true, endsAt: true },
      }),
    ]);
    return { upcoming, past };
  }

  /** Cancela (elimina físicamente) una reserva propia y aún no empezada. */
  async cancel(userId: string, id: string) {
    const booking = await this.prisma.booking.findUnique({ where: { id } });
    if (!booking) {
      throw new NotFoundException('La reserva no existe.');
    }
    if (booking.userId !== userId) {
      throw new ForbiddenException(
        'No puedes cancelar una reserva de otro usuario.',
      );
    }
    if (booking.startsAt <= new Date()) {
      throw new BadRequestException(
        'No se pueden cancelar reservas ya empezadas o pasadas.',
      );
    }
    await this.prisma.booking.delete({ where: { id } });
  }

  private async isCustomClosure(date: string): Promise<boolean> {
    const count = await this.prisma.customClosure.count({ where: { date: new Date(date) } });
    return count > 0;
  }

  private async fetchDayBookings(date: string) {
    // Intervalo semiabierto [inicio del día, inicio del día siguiente).
    const nextDate = format(addDays(parseISO(date), 1), 'yyyy-MM-dd');
    const dayStart = fromZonedTime(`${date}T00:00:00`, TIMEZONE);
    const dayEnd = fromZonedTime(`${nextDate}T00:00:00`, TIMEZONE);
    return this.prisma.booking.findMany({
      where: { startsAt: { gte: dayStart, lt: dayEnd } },
      select: { startsAt: true, endsAt: true, userId: true },
    });
  }
}
