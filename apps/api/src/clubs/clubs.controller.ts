import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import type { Request } from 'express';
import type { Club, ClubCard } from '@commonroom/contracts';

import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { ClubsService } from './clubs.service';
import { CreateClubDto } from './dto/create-club.dto';

@Controller('clubs')
@UseGuards(JwtAuthGuard)
export class ClubsController {
  constructor(private readonly clubsService: ClubsService) {}

  @Post()
  create(
    @Req() request: Request & { user: { id: string } },
    @Body() dto: CreateClubDto,
  ): Promise<Club> {
    return this.clubsService.create(request.user.id, dto);
  }

  @Get()
  findAll(
    @Req() request: Request & { user: { id: string } },
  ): Promise<ClubCard[]> {
    return this.clubsService.findAll(request.user.id);
  }

  @Get(':id')
  findOne(
    @Req() request: Request & { user: { id: string } },
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<Club> {
    return this.clubsService.findOne(request.user.id, id);
  }
}