-- AlterTable
ALTER TABLE "Media"
ADD CONSTRAINT "Media_totalUnits_positive"
CHECK ("totalUnits" > 0);

-- AlterTable
ALTER TABLE "Media"
ADD CONSTRAINT "Media_percent_total_is_100"
CHECK ("progressUnit" <> 'PERCENT' OR "totalUnits" = 100);

-- AlterTable
ALTER TABLE "Media"
ADD CONSTRAINT "Media_progressUnit_matches_type"
CHECK (
  ("type" = 'BOOK' AND "progressUnit" IN ('PAGE', 'CHAPTER', 'PERCENT'))
  OR ("type" = 'MOVIE' AND "progressUnit" IN ('MINUTE', 'PERCENT'))
  OR ("type" = 'SERIES' AND "progressUnit" IN ('EPISODE', 'PERCENT'))
  OR ("type" = 'ANIME' AND "progressUnit" IN ('EPISODE', 'PERCENT'))
);