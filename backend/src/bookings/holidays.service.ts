import { Injectable } from '@nestjs/common';
import Holidays from 'date-holidays';

/**
 * Detecta festivos oficiales de Canarias (nacionales + autonómicos).
 * La instancia de date-holidays es costosa de crear; se hace una vez por
 * proceso y los resultados se cachean por fecha (string YYYY-MM-DD).
 */
@Injectable()
export class HolidaysService {
  private readonly hd = new Holidays('ES', 'CN');
  private readonly cache = new Map<string, boolean>();

  isHoliday(date: string): boolean {
    const cached = this.cache.get(date);
    if (cached !== undefined) return cached;

    // Pasamos mediodía UTC para evitar ambigüedades en el límite de día.
    const holidays = this.hd.isHoliday(new Date(`${date}T12:00:00Z`));
    const result =
      Array.isArray(holidays) && holidays.some((h) => h.type === 'public');

    this.cache.set(date, result);
    return result;
  }
}
