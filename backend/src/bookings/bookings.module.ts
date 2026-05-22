import { Module } from '@nestjs/common';
import { BookingsController } from './bookings.controller';
import { BookingsService } from './bookings.service';
import { HolidaysService } from './holidays.service';

@Module({
  controllers: [BookingsController],
  providers: [BookingsService, HolidaysService],
})
export class BookingsModule {}
