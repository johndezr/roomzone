/**
 * Integration test — Feature 08: concurrencia de reservas.
 *
 * Dispara dos `create()` concurrentes sobre el mismo slot y verifica que
 * solo uno triunfa y el otro recibe 409 / SLOT_TAKEN.
 *
 * Usa la BD real `roomzone_test` (no mocks). Requiere que la BD esté disponible
 * y que las migraciones (incluida la de btree_gist + exclusion constraint) estén
 * aplicadas.
 */

import { Test } from '@nestjs/testing';
import { ConflictException } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';
import { BookingsService } from './bookings.service';
import { PrismaService } from '../prisma/prisma.service';
import { HolidaysService } from './holidays.service';
import { slotStartsForDate } from './booking-time';
import { addDays, format } from 'date-fns';
import { formatInTimeZone } from 'date-fns-tz';
import { TIMEZONE } from './booking-config';

const TEST_DB =
  process.env.TEST_DATABASE_URL ??
  'postgresql://roomzone:roomzone@localhost:5433/roomzone_test?schema=public';

/** Un lunes laborable suficientemente futuro para evitar validaciones de pasado. */
function nextMonday(): string {
  const d = new Date();
  d.setUTCHours(0, 0, 0, 0);
  // Avanza hasta el próximo lunes (o lunes+7 si hoy es lunes, para evitar "hoy").
  const dayOfWeek = d.getUTCDay(); // 0=Dom, 1=Lun, …, 6=Sáb
  const daysUntilMonday = dayOfWeek === 1 ? 7 : (8 - dayOfWeek) % 7;
  d.setUTCDate(d.getUTCDate() + daysUntilMonday + 7); // +7 para asegurar distancia
  return format(addDays(d, 0), 'yyyy-MM-dd');
}

describe('BookingsService — concurrencia (integración con BD real)', () => {
  let service: BookingsService;
  let testPrisma: PrismaClient;
  let testUserId: string;
  let testDate: string;
  let slotIso: string;

  beforeAll(async () => {
    testPrisma = new PrismaClient({ datasources: { db: { url: TEST_DB } } });
    await testPrisma.$connect();

    // Usuario de prueba ad-hoc.
    const user = await testPrisma.user.create({
      data: {
        email: `concurrency-test-${Date.now()}@test.local`,
        passwordHash: 'x',
        firstName: 'Test',
        lastName: 'User',
        role: 'USER',
      },
    });
    testUserId = user.id;

    testDate = nextMonday();
    slotIso = slotStartsForDate(testDate)[2].toISOString(); // 09:00

    // Módulo NestJS con PrismaService apuntando al test DB.
    class TestPrismaService extends PrismaService {
      constructor() {
        super({ datasources: { db: { url: TEST_DB } } });
      }
    }

    const module = await Test.createTestingModule({
      providers: [
        BookingsService,
        HolidaysService,
        { provide: PrismaService, useClass: TestPrismaService },
      ],
    }).compile();

    service = module.get(BookingsService);
    await module.get(PrismaService).onModuleInit();
  });

  afterAll(async () => {
    await testPrisma.booking.deleteMany({ where: { userId: testUserId } });
    await testPrisma.user.delete({ where: { id: testUserId } });
    await testPrisma.$disconnect();
  });

  beforeEach(async () => {
    await testPrisma.booking.deleteMany({ where: { userId: testUserId } });
  });

  it('dos create() concurrentes sobre el mismo slot: solo uno gana, el otro obtiene 409 SLOT_TAKEN', async () => {
    const results = await Promise.allSettled([
      service.create(testUserId, slotIso, 30),
      service.create(testUserId, slotIso, 30),
    ]);

    const fulfilled = results.filter((r) => r.status === 'fulfilled');
    const rejected = results.filter((r) => r.status === 'rejected');

    expect(fulfilled).toHaveLength(1);
    expect(rejected).toHaveLength(1);

    const err = (rejected[0] as PromiseRejectedResult).reason as ConflictException;
    expect(err).toBeInstanceOf(ConflictException);
    expect((err.getResponse() as Record<string, string>).code).toBe('SLOT_TAKEN');

    // Solo existe una reserva en BD.
    const saved = await testPrisma.booking.findMany({
      where: { userId: testUserId },
    });
    expect(saved).toHaveLength(1);
  });
});
