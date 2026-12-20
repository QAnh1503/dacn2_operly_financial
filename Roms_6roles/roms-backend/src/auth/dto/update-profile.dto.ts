import { Transform } from 'class-transformer';
import { IsEmail, IsOptional, IsString, Matches, MaxLength } from 'class-validator';

const raw = () => Transform(({ obj, key }) => obj[key]);

export class UpdateProfileDto {
  @raw() @IsOptional() @IsString() @Matches(/\S/) @MaxLength(150)
  fullName?: string;

  @raw() @IsOptional() @IsString() @Matches(/^\+?\d{8,15}$/)
  phone?: string;

  @Transform(({ obj, key }) => obj[key] === '' ? null : obj[key])
  @IsOptional() @IsEmail() @MaxLength(254)
  email?: string | null;
}
