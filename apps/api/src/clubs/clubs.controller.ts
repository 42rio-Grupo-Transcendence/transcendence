import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import type { Request } from 'express';
import type { Club, ClubCard, ClubMember } from '@commonroom/contracts';

import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { ClubsService } from './clubs.service';
import { CreateClubDto } from './dto/create-club.dto';
import { UpdateClubDto } from './dto/update-club.dto';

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

  @Post(':id/join')
  join(
    @Req() request: Request & { user: { id: string } },
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<ClubMember> {
    return this.clubsService.join(request.user.id, id);
  }
  
  @Get(':id/members')
  listMembers(
    @Req() request: Request & { user: { id: string } },
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<ClubMember[]> {
    return this.clubsService.listMembers(request.user.id, id);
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

  @Patch(':id')
  update(
    @Req() request: Request & { user: { id: string } },
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateClubDto,
  ): Promise<Club> {
    return this.clubsService.update(request.user.id, id, dto);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(
    @Req() request: Request & { user: { id: string } },
    @Param('id', ParseUUIDPipe) id: string,
    @Query('confirm') confirm?: string,
  ): Promise<void> {
    return this.clubsService.remove(request.user.id, id, confirm === 'true');
  }
}
