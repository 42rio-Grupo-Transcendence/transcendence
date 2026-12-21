import { ConflictException, Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import type { Club } from '@commonroom/contracts';

import { PrismaService } from '../prisma/prisma.service';
import { CreateClubDto } from './dto/create-club.dto';

@Injectable()
export class ClubsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(ownerId: string, dto: CreateClubDto): Promise<Club> {
    const slug = await this.allocateSlug(dto.name);

    try {
      const club = await this.prisma.club.create({
        data: {
          name: dto.name.trim(),
          slug,
          description: dto.description.trim(),
          language: dto.language.trim(),
          rules: dto.rules.trim(),
          privacy: dto.privacy ?? 'PUBLIC',
          ownerId,
        },
      });

      return this.toContract(club);
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        throw new ConflictException('Club slug already exists');
      }

      throw error;
    }
  }

  private async allocateSlug(name: string): Promise<string> {
    const base = this.slugify(name) || 'clube';
    let candidate = base;
    let suffix = 2;

    while (
      await this.prisma.club.findUnique({
        where: { slug: candidate },
        select: { id: true },
      })
    ) {
      candidate = `${base}-${suffix}`;
      suffix += 1;
    }

    return candidate;
  }

  private slugify(name: string): string {
    return name
      .normalize('NFD')
      .replace(/\p{M}/gu, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 60);
  }

  private toContract(club: {
    id: string;
    name: string;
    slug: string;
    description: string;
    language: string;
    rules: string;
    privacy: Club['privacy'];
    ownerId: string;
    createdAt: Date;
    updatedAt: Date;
  }): Club {
    return {
      id: club.id,
      name: club.name,
      slug: club.slug,
      description: club.description,
      language: club.language,
      rules: club.rules,
      privacy: club.privacy,
      ownerId: club.ownerId,
      createdAt: club.createdAt.toISOString(),
      updatedAt: club.updatedAt.toISOString(),
    };
  }
}