import { IsISO8601, Matches } from 'class-validator';

export class DayQueryDto {
  // Matches fija el formato YYYY-MM-DD; IsISO8601 strict rechaza fechas de
  // calendario imposibles (p.ej. 2026-13-45) que el regex dejaría pasar.
  @Matches(/^\d{4}-\d{2}-\d{2}$/, {
    message: 'Fecha inválida. Formato esperado: YYYY-MM-DD.',
  })
  @IsISO8601(
    { strict: true },
    { message: 'Fecha inválida. Formato esperado: YYYY-MM-DD.' },
  )
  date!: string;
}
