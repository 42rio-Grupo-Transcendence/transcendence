import { Body, Controller, Post, Req, UseGuards } from '@nestjs/common';
import type { Request } from 'express';
import type { Club } from '@commonroom/contracts';

import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { ClubsService } from './clubs.service';
import { CreateClubDto } from './dto/create-club.dto';

@Controller('clubs')
export class ClubsController {
  constructor(private readonly clubsService: ClubsService) {}

  @Post()
  @UseGuards(JwtAuthGuard)
  create(
    @Req() request: Request & { user: { id: string } },
    @Body() dto: CreateClubDto,
  ): Promise<Club> {
    return this.clubsService.create(request.user.id, dto);
  }
}