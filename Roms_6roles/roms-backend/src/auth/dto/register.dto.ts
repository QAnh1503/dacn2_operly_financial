import { Transform } from 'class-transformer';
import { IsEmail, IsString, Matches, MaxLength, MinLength, ValidateIf } from 'class-validator';

// Keep implicit conversion in the global pipe from coercing e.g. a numeric password.
const raw = () => Transform(({ obj, key }) => obj[key]);

export class RegisterDto {
  @raw() @IsString() @Matches(/\S/) @MaxLength(150)
  fullName!: string;

  @raw() @IsString() @Matches(/^\+?\d{8,15}$/)
  phone!: string;

  @raw() @ValidateIf((_, value) => value !== undefined) @IsEmail() @MaxLength(254)
  email?: string;

  @raw() @IsString() @Matches(/\S/) @MinLength(6) @MaxLength(72)
  password!: string;
}
