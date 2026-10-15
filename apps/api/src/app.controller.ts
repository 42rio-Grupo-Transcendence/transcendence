import { Controller, Get } from '@nestjs/common';
import { PrismaService } from './prisma/prisma.service';

@Controller()
export class AppController {
  constructor(private readonly prisma: PrismaService) {}

  @Get('health')
  getHealth() {
    return {
      status: 'ok',
      service: 'commonroom-api',
    };
  }

  @Get('users')
  async getUsers() {
    return this.prisma.user.findMany();
  }
}