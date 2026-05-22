import { IsIn, IsISO8601 } from 'class-validator';

export class CreateBookingDto {
  @IsISO8601({}, { message: 'startsAt debe ser una fecha ISO 8601 válida.' })
  startsAt!: string;

  @IsIn([30, 60], { message: 'La duración debe ser 30 o 60 minutos.' })
  duration!: number;
}
