import {
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Query,
  UseGuards,
} from '@nestjs/common';
import type { MediaDetail, PaginatedMedia } from '@commonroom/contracts';

import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { ListMediaDto } from './dto/list-media.dto';
import { MediaService } from './media.service';

@Controller('media')
@UseGuards(JwtAuthGuard)
export class MediaController {
  constructor(private readonly mediaService: MediaService) {}

  @Get()
  findAll(@Query() query: ListMediaDto): Promise<PaginatedMedia> {
    return this.mediaService.findAll(query.page ?? 1, query.limit ?? 20);
  }

  @Get(':id')
  findOne(@Param('id', ParseUUIDPipe) id: string): Promise<MediaDetail> {
    return this.mediaService.findOne(id);
  }
}