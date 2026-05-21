import { IsString, MaxLength } from 'class-validator';

/**
 * DTO mínimo: solo aplica límites de sanitación de input.
 * La política real (mínimo, letra, número) se valida con `validatePasswordPolicy`
 * en el controller — single source of truth para reglas de negocio.
 */
export class InitialPasswordChangeDto {
  @IsString()
  @MaxLength(200)
  newPassword!: string;

  @IsString()
  @MaxLength(200)
  confirmPassword!: string;
}
