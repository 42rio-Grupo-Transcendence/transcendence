export type MediaType = 'BOOK' | 'MOVIE' | 'SERIES' | 'ANIME';
export type ProgressUnit =
  'PAGE' | 'CHAPTER' | 'MINUTE' | 'EPISODE' | 'PERCENT';
export type ExternalSource =
  'LOCAL' | 'TMDB' | 'OPEN_LIBRARY' | 'GOOGLE_BOOKS' | 'ANILIST' | 'JIKAN';

export type MediaDetail = {
  id: string;
  type: MediaType;
  title: string;
  originalTitle: string | null;
  synopsis: string | null;
  coverUrl: string | null;
  releaseYear: number | null;
  progressUnit: ProgressUnit;
  totalUnits: number;
  externalSource: ExternalSource;
  externalId: string | null;
  syncedAt: string | null;
  genres: string[];
  creators: string[];
  attributes: Record<string, unknown>;
  sequenceValid: boolean;
  createdAt: string;
  updatedAt: string;
};

export type MediaCard = {
  id: string;
  type: MediaType;
  title: string;
  coverUrl: string | null;
  releaseYear: number | null;
  genres: string[];
};

export type PaginatedMedia = {
  items: MediaCard[];
  page: number;
  limit: number;
  total: number;
};
