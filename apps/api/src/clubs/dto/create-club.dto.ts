import { ClubPrivacy } from '@prisma/client';
import {
  IsEnum,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
} from 'class-validator';

export class CreateClubDto {
  @IsString()
  @MinLength(3)
  @MaxLength(80)
  name: string;

  @IsString()
  @MaxLength(500)
  description: string;

  @IsString()
  @MinLength(2)
  @MaxLength(16)
  language: string;

  @IsString()
  @MaxLength(2000)
  rules: string;

  @IsOptional()
  @IsEnum(ClubPrivacy)
  privacy?: ClubPrivacy;
}
