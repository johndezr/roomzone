import { IsOptional, IsString, Matches, MaxLength } from 'class-validator';

const NON_WHITESPACE = /\S/;

export class UpdateMeDto {
  @IsString()
  @Matches(NON_WHITESPACE, { message: 'El nombre es obligatorio.' })
  @MaxLength(100)
  firstName!: string;

  @IsString()
  @Matches(NON_WHITESPACE, { message: 'Los apellidos son obligatorios.' })
  @MaxLength(100)
  lastName!: string;

  @IsOptional()
  @IsString()
  @MaxLength(30)
  phone?: string;
}
