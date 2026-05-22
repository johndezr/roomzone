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
import { PrismaService } from '../prisma/prisma.service';
import { TIMEZONE } from './booking-config';
import { generateSlots } from './slots';
import { validateBooking, type BookingError } from './booking-validation';
import { HolidaysService } from './holidays.service';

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
    const bookings = await this.fetchDayBookings(date);
    const result = generateSlots({ date, bookings, userId, isHoliday, now });
    return { date, ...result };
  }

  async create(userId: string, startsAtIso: string, duration: number) {
    const now = new Date();
    const startsAt = new Date(startsAtIso);
    const date = formatInTimeZone(startsAt, TIMEZONE, 'yyyy-MM-dd');
    const isHoliday = this.holidays.isHoliday(date);
    const dayBookings = await this.fetchDayBookings(date);

    const validation = validateBooking({
      proposal: { startsAt, durationMinutes: duration },
      dayBookings,
      userId,
      isHoliday,
      now,
    });

    if (!validation.ok) {
      if (validation.error === 'CooldownActivo') {
        throw new BadRequestException({
          message: cooldownMessage(validation.cooldownBooking),
          code: 'COOLDOWN_ACTIVE',
        });
      }
      const message = ERROR_MESSAGES[validation.error];
      if (validation.error === 'SlotOcupado') {
        throw new ConflictException(message);
      }
      throw new BadRequestException(message);
    }

    const endsAt = addMinutes(startsAt, duration);
    return this.prisma.booking.create({
      data: { userId, startsAt, endsAt },
    });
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
