import { IsString, MaxLength } from 'class-validator';

/**
 * DTO mínimo (solo sanitación de input). Las reglas reales:
 * - currentPassword se valida en el controller con bcrypt contra el hash en BD.
 * - newPassword se valida con `validatePasswordPolicy` (single source de truth).
 * - newPassword === confirmPassword se valida en el controller.
 */
export class PasswordChangeDto {
  @IsString()
  @MaxLength(200)
  currentPassword!: string;

  @IsString()
  @MaxLength(200)
  newPassword!: string;

  @IsString()
  @MaxLength(200)
  confirmPassword!: string;
}
