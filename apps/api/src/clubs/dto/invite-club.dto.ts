import { IsUUID } from 'class-validator';

export class InviteClubDto {
  @IsUUID()
  userId: string;
}
