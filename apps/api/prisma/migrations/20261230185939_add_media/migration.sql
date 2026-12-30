-- CreateEnum
CREATE TYPE "MediaType" AS ENUM ('BOOK', 'MOVIE', 'SERIES', 'ANIME');

-- CreateEnum
CREATE TYPE "ProgressUnit" AS ENUM ('PAGE', 'CHAPTER', 'MINUTE', 'EPISODE', 'PERCENT');

-- CreateEnum
CREATE TYPE "ExternalSource" AS ENUM ('LOCAL', 'TMDB', 'OPEN_LIBRARY', 'GOOGLE_BOOKS', 'ANILIST', 'JIKAN');

-- CreateTable
CREATE TABLE "Media" (
    "id" TEXT NOT NULL,
    "type" "MediaType" NOT NULL,
    "title" TEXT NOT NULL,
    "originalTitle" TEXT,
    "synopsis" TEXT,
    "coverUrl" TEXT,
    "releaseYear" INTEGER,
    "progressUnit" "ProgressUnit" NOT NULL,
    "totalUnits" INTEGER NOT NULL,
    "externalSource" "ExternalSource" NOT NULL DEFAULT 'LOCAL',
    "externalId" TEXT,
    "syncedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Media_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Media_type_releaseYear_idx" ON "Media"("type", "releaseYear");

-- CreateIndex
CREATE INDEX "Media_title_idx" ON "Media"("title");
