import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Post,
  Query,
} from '@nestjs/common';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import type { AuthenticatedUser } from '../auth/authenticated-user.type';
import { BookingsService } from './bookings.service';
import { DayQueryDto } from './dto/day-query.dto';
import { CreateBookingDto } from './dto/create-booking.dto';

@Controller('bookings')
export class BookingsController {
  constructor(private readonly bookings: BookingsService) {}

  @Get('day')
  getDay(
    @Query() query: DayQueryDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.bookings.getDay(query.date, user.id);
  }

  @Post()
  @HttpCode(HttpStatus.CREATED)
  create(
    @Body() dto: CreateBookingDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.bookings.create(user.id, dto.startsAt, dto.duration);
  }
}
