import { useState } from 'react';
import { EyeOff, LockKeyhole, Star } from 'lucide-react';

export function SpoilerReview({
  author,
  rating,
  text,
}: {
  author: string;
  rating: number;
  text: string;
}) {
  const [revealed, setRevealed] = useState(false);

  if (!revealed) {
    return (
      <button
        type="button"
        aria-expanded="false"
        onClick={() => setRevealed(true)}
        className="flex w-full items-center gap-3 rounded-xl border border-border bg-muted/60 p-4 text-left transition-colors hover:border-primary focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
      >
        <LockKeyhole
          className="size-5 shrink-0 text-muted-foreground"
          aria-hidden="true"
        />
        <span className="min-w-0">
          <span className="block text-sm font-semibold">
            Review marcada como spoiler
          </span>
          <span className="mt-1 block text-xs text-muted-foreground sm:text-sm">
            {author} · {rating} de 5 · toque para revelar
          </span>
        </span>
      </button>
    );
  }

  return (
    <article className="rounded-xl border border-primary/50 bg-card p-4">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm font-semibold">
          {author} · {rating} de 5
        </p>
        <Star className="size-4 fill-primary text-primary" aria-hidden="true" />
      </div>
      <p className="mt-3 text-sm leading-6 text-muted-foreground">{text}</p>
      <button
        type="button"
        aria-expanded="true"
        onClick={() => setRevealed(false)}
        className="mt-4 inline-flex items-center gap-2 rounded-md px-1 py-1 text-xs font-medium text-muted-foreground underline-offset-4 hover:text-foreground hover:underline focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
      >
        <EyeOff className="size-4" aria-hidden="true" /> Ocultar spoiler
      </button>
    </article>
  );
}
