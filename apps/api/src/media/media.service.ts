import { Injectable, NotFoundException } from '@nestjs/common';
import type { MediaDetail } from '@commonroom/contracts';

import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class MediaService {
  constructor(private readonly prisma: PrismaService) {}

  async findOne(id: string): Promise<MediaDetail> {
    const media = await this.prisma.media.findUnique({
      where: { id },
      include: { metadata: true },
    });

    if (!media) {
      throw new NotFoundException('Media not found');
    }

    return this.toDetail(media);
  }

  private toDetail(media: {
    id: string;
    type: MediaDetail['type'];
    title: string;
    originalTitle: string | null;
    synopsis: string | null;
    coverUrl: string | null;
    releaseYear: number | null;
    progressUnit: MediaDetail['progressUnit'];
    totalUnits: number;
    externalSource: MediaDetail['externalSource'];
    externalId: string | null;
    syncedAt: Date | null;
    createdAt: Date;
    updatedAt: Date;
    metadata: {
      genres: string[];
      creators: string[];
      attributes: unknown;
    } | null;
  }): MediaDetail {
    const attributes = this.asAttributes(media.metadata?.attributes);

    return {
      id: media.id,
      type: media.type,
      title: media.title,
      originalTitle: media.originalTitle,
      synopsis: media.synopsis,
      coverUrl: media.coverUrl,
      releaseYear: media.releaseYear,
      progressUnit: media.progressUnit,
      totalUnits: media.totalUnits,
      externalSource: media.externalSource,
      externalId: media.externalId,
      syncedAt: media.syncedAt ? media.syncedAt.toISOString() : null,
      genres: media.metadata?.genres ?? [],
      creators: media.metadata?.creators ?? [],
      attributes,
      sequenceValid: this.isSequenceValid(
        media.type,
        media.progressUnit,
        media.totalUnits,
        attributes,
      ),
      createdAt: media.createdAt.toISOString(),
      updatedAt: media.updatedAt.toISOString(),
    };
  }

  private asAttributes(value: unknown): Record<string, unknown> {
    if (value && typeof value === 'object' && !Array.isArray(value)) {
      return value as Record<string, unknown>;
    }

    return {};
  }

  private isSequenceValid(
    type: MediaDetail['type'],
    progressUnit: MediaDetail['progressUnit'],
    totalUnits: number,
    attributes: Record<string, unknown>,
  ): boolean {
    if (totalUnits <= 0) {
      return false;
    }

    if (type === 'BOOK') {
      return (
        progressUnit === 'PAGE' ||
        progressUnit === 'CHAPTER' ||
        progressUnit === 'PERCENT'
      );
    }

    if (type === 'MOVIE') {
      return progressUnit === 'MINUTE' || progressUnit === 'PERCENT';
    }

    if (progressUnit !== 'EPISODE' && progressUnit !== 'PERCENT') {
      return false;
    }

    const episodeCount = attributes.episodeCount;
    if (
      episodeCount !== undefined &&
      (typeof episodeCount !== 'number' || episodeCount !== totalUnits)
    ) {
      return false;
    }

    const seasonCount = attributes.seasonCount;
    if (
      seasonCount !== undefined &&
      (typeof seasonCount !== 'number' || seasonCount < 1)
    ) {
      return false;
    }

    return true;
  }
}
