import { Type } from 'class-transformer';
import { IsString, Matches, MaxLength } from 'class-validator';

export class ResolveQrDto {
  // Keep the submitted JSON type even when the global pipe enables implicit conversion.
  @Type(() => Object)
  @IsString()
  @MaxLength(512)
  @Matches(/\S/, { message: 'qrToken must not be blank' })
  qrToken!: string;
}
