import { ClubRole } from '@prisma/client';
import { IsIn } from 'class-validator';

export class UpdateClubMemberDto {
  @IsIn(['MODERATOR', 'MEMBER'])
  role: ClubRole;
}
