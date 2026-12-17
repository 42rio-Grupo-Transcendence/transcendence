import { BookOpen, Clapperboard, Film, Plus, Star } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { Button } from './button';
import { Badge } from './badge';

export type MediaType = 'Livro' | 'Filme' | 'Série' | 'Anime';

const variants = {
  Livro: 'book',
  Filme: 'film',
  Série: 'series',
  Anime: 'anime',
} as const;

const coverIcons: Record<MediaType, LucideIcon> = {
  Livro: BookOpen,
  Filme: Film,
  Série: Clapperboard,
  Anime: Clapperboard,
};

export function MediaCard({
  title,
  creator,
  type,
  rating,
  cover,
  onAction,
}: {
  title: string;
  creator: string;
  type: MediaType;
  rating: number;
  cover?: string;
  onAction: () => void;
}) {
  const score = Math.max(1, Math.min(5, rating));
  const PlaceholderIcon = coverIcons[type];

  return (
    <article className="min-w-0">
      <div
        className={
          cover
            ? 'book-art relative aspect-[2/3] overflow-hidden rounded-lg'
            : 'relative flex aspect-[2/3] flex-col items-center justify-center gap-3 overflow-hidden rounded-lg border border-border bg-muted p-4 text-center'
        }
      >
        {cover ? (
          <img
            src={cover}
            alt={`Capa de ${title}`}
            loading="lazy"
            className="h-full w-full object-cover"
          />
        ) : (
          <>
            <PlaceholderIcon
              size={30}
              strokeWidth={1.5}
              aria-hidden
              className="text-muted-foreground"
            />
            <span className="line-clamp-2 font-serif text-lg leading-tight text-foreground">
              {title}
            </span>
            <span className="text-[9px] uppercase tracking-widest text-muted-foreground">
              Sem capa
            </span>
          </>
        )}
        <Button
          size="icon"
          onClick={onAction}
          className="absolute bottom-2 right-2 z-20 size-7 rounded-full"
          aria-label={`Salvar ${title}`}
        >
          <Plus />
        </Button>
      </div>
      <div className="mt-3">
        <Badge variant={variants[type]}>{type}</Badge>
        <h4 className="mt-2 truncate text-sm font-medium">{title}</h4>
        <p className="mt-1 truncate text-xs text-muted-foreground">{creator}</p>
        <div
          aria-label={`Nota ${score} de 5 estrelas`}
          className="mt-2 flex items-center gap-0.5 text-primary"
        >
          {[1, 2, 3, 4, 5].map((n) => (
            <Star
              key={n}
              size={11}
              fill={n <= Math.round(score) ? 'currentColor' : 'none'}
            />
          ))}
          <span className="ml-1 text-[10px] text-muted-foreground">
            {score.toFixed(1)}
          </span>
        </div>
      </div>
    </article>
  );
}
