import { BadRequestException, Injectable } from '@nestjs/common';
import { addDays, format, parseISO, startOfMonth, endOfMonth } from 'date-fns';
import { fromZonedTime } from 'date-fns-tz';
import { PrismaService } from '../../prisma/prisma.service';
import { HolidaysService } from '../../bookings/holidays.service';
import { isWeekend } from '../../bookings/booking-time';
import { TIMEZONE } from '../../bookings/booking-config';

type ClosureType = 'weekend' | 'holiday' | 'custom';

@Injectable()
export class ClosuresService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly holidays: HolidaysService,
  ) {}

  async getMonth(month: string): Promise<{ date: string; type: ClosureType }[]> {
    const monthStart = parseISO(`${month}-01`);
    const monthEnd = endOfMonth(monthStart);
    const customClosures = await this.prisma.customClosure.findMany({
      where: { date: { gte: monthStart, lte: monthEnd } },
      select: { date: true },
    });
    const customSet = new Set(customClosures.map((c) => format(c.date, 'yyyy-MM-dd')));

    const result: { date: string; type: ClosureType }[] = [];
    let current = startOfMonth(monthStart);
    while (current <= monthEnd) {
      const dateStr = format(current, 'yyyy-MM-dd');
      if (isWeekend(dateStr)) {
        result.push({ date: dateStr, type: 'weekend' });
      } else if (this.holidays.isHoliday(dateStr)) {
        result.push({ date: dateStr, type: 'holiday' });
      } else if (customSet.has(dateStr)) {
        result.push({ date: dateStr, type: 'custom' });
      }
      current = addDays(current, 1);
    }
    return result;
  }

  async createClosure(date: string): Promise<void> {
    if (isWeekend(date)) {
      throw new BadRequestException('No se puede marcar un fin de semana como cierre custom.');
    }
    if (this.holidays.isHoliday(date)) {
      throw new BadRequestException('Este día ya es festivo oficial.');
    }
    const existing = await this.prisma.customClosure.findUnique({ where: { date: new Date(date) } });
    if (existing) {
      throw new BadRequestException('Este día ya está marcado como cierre custom.');
    }

    const dayStart = fromZonedTime(`${date}T00:00:00`, TIMEZONE);
    const dayEnd = fromZonedTime(`${format(addDays(parseISO(date), 1), 'yyyy-MM-dd')}T00:00:00`, TIMEZONE);
    const bookingCount = await this.prisma.booking.count({
      where: { startsAt: { gte: dayStart, lt: dayEnd } },
    });
    if (bookingCount > 0) {
      throw new BadRequestException(
        `Este día tiene ${bookingCount} reserva${bookingCount !== 1 ? 's' : ''}. Cancélalas antes de marcar el día como cerrado.`,
      );
    }

    await this.prisma.customClosure.create({ data: { date: new Date(date) } });
  }

  async deleteClosure(date: string): Promise<void> {
    const existing = await this.prisma.customClosure.findUnique({ where: { date: new Date(date) } });
    if (!existing) {
      throw new BadRequestException('No existe un cierre custom para esa fecha.');
    }
    await this.prisma.customClosure.delete({ where: { date: new Date(date) } });
  }
}
