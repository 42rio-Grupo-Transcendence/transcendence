import {
  createFileRoute,
  Link,
  useRouter,
  useLocation,
} from '@tanstack/react-router';
import { useState, type FormEvent } from 'react';
import {
  ArrowLeft,
  BookOpen,
  Check,
  ChevronRight,
  Film,
  Plus,
  Sparkles,
  Star,
  Tv,
} from 'lucide-react';
import { toast } from 'sonner';
import { Button, buttonVariants } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Modal } from '@/components/ui/modal';
import { SpoilerReview } from '@/components/ui/spoiler-review';
import { Textarea } from '@/components/ui/textarea';
import { useProgress } from '@/components/app/progress-context';
import { getMediaDetail, type MediaKind } from '@/lib/media-data';

export const Route = createFileRoute('/media/$id')({
  head: ({ params }) => {
    const media = getMediaDetail(params.id);
    const description = `Conheça ${media.title}, encontre clubes e leia reviews sem spoilers no CommonRoom.`;
    return {
      meta: [
        { title: `${media.title} · CommonRoom` },
        { name: 'description', content: description },
        { property: 'og:title', content: `${media.title} · CommonRoom` },
        { property: 'og:description', content: description },
        { property: 'og:type', content: 'article' },
        { name: 'twitter:card', content: 'summary_large_image' },
      ],
    };
  },
  component: MediaDetailPage,
});

const KIND_ICON = { Livro: BookOpen, Filme: Film, Anime: Tv } as const;

function MediaDetailPage() {
  const { id } = Route.useParams();
  const media = getMediaDetail(id);
  const router = useRouter();
  const hash = useLocation({ select: (location) => location.hash });
  const { history } = useProgress();
  const [savedFor, setSavedFor] = useState<string | null>(null);
  const [reviewOpen, setReviewOpen] = useState(hash === 'avaliar');
  const [rating, setRating] = useState(0);
  const [reviewText, setReviewText] = useState('');
  const [containsSpoiler, setContainsSpoiler] = useState(false);
  const saved = savedFor === media.id;
  // Opening /media/:id#avaliar shows the review dialog; adjust state during render
  // instead of in an effect so the dialog opens on the first paint.
  const [seenHash, setSeenHash] = useState(hash);
  if (hash !== seenHash) {
    setSeenHash(hash);
    if (hash === 'avaliar') setReviewOpen(true);
  }

  const goBack = () => {
    const cameFromApp =
      document.referrer &&
      new URL(document.referrer).origin === window.location.origin;
    if (router.history.canGoBack() || cameFromApp) router.history.back();
    else window.location.assign('/discover');
  };

  const toggleSaved = () => {
    if (saved) {
      setSavedFor(null);
      toast('Removido dos Salvos neste exemplo');
      return;
    }
    setSavedFor(media.id);
    toast.success('Salvo na aba Salvos do seu Perfil');
  };

  const submitReview = (event: FormEvent) => {
    event.preventDefault();
    if (!rating) return;
    setReviewOpen(false);
    setRating(0);
    setReviewText('');
    setContainsSpoiler(false);
    toast.success('Avaliação de exemplo concluída');
  };

  return (
    <div className="mx-auto max-w-3xl space-y-8 px-4 py-5 md:px-8 md:py-8">
      <button
        type="button"
        onClick={goBack}
        className="hidden items-center gap-1 rounded-md px-2 py-1 text-sm text-muted-foreground transition-colors hover:bg-primary/15 hover:text-foreground focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring md:inline-flex"
      >
        <ArrowLeft className="size-4" aria-hidden="true" /> Voltar
      </button>

      <section
        aria-labelledby="media-title"
        className="flex gap-4 sm:gap-6 md:gap-8"
      >
        <MediaCover src={media.cover} title={media.title} kind={media.kind} />
        <div className="flex min-w-0 flex-1 flex-col justify-center">
          <h1
            id="media-title"
            className="break-words font-serif text-2xl font-semibold sm:text-3xl md:text-4xl"
          >
            {media.title}
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">{media.by}</p>
          <p className="mt-1 text-xs text-muted-foreground sm:text-sm">
            {[media.kind, media.year, ...media.genres].join(' · ')}
          </p>
          {history[media.id] && (
            <p className="mt-3 text-sm font-medium text-accent dark:text-primary">
              Concluído no seu histórico · exemplo desta sessão
            </p>
          )}
          <div className="mt-5 grid grid-cols-2 gap-2 sm:max-w-xs">
            <Button
              type="button"
              variant={saved ? 'default' : 'outline'}
              aria-pressed={saved}
              onClick={toggleSaved}
              className="px-2 sm:px-4"
            >
              {saved ? (
                <>
                  <Check aria-hidden="true" /> Salvo
                </>
              ) : (
                'Salvar'
              )}
            </Button>
            <Button
              type="button"
              variant="secondary"
              onClick={() => setReviewOpen(true)}
              className="px-2 sm:px-4"
            >
              Avaliar
            </Button>
          </div>
        </div>
      </section>

      <section aria-labelledby="synopsis-title">
        <h2 id="synopsis-title" className="font-serif text-xl font-semibold">
          Sinopse sem spoilers
        </h2>
        <p className="mt-3 text-sm leading-7 text-muted-foreground sm:text-base">
          {media.synopsis}
        </p>
      </section>

      <section aria-labelledby="clubs-title">
        <h2 id="clubs-title" className="font-serif text-xl font-semibold">
          Clubes discutindo esta obra
        </h2>
        {media.clubs.length > 0 ? (
          <ul className="mt-4 space-y-3">
            {media.clubs.map((club) => {
              const Icon = club.icon === 'sci-fi' ? Sparkles : BookOpen;
              return (
                <li key={club.id}>
                  <Link
                    to="/clubs/$id"
                    params={{ id: club.id }}
                    className="group flex items-center gap-3 rounded-xl border border-border bg-card p-4 transition-colors hover:border-primary"
                  >
                    <span className="flex size-12 shrink-0 items-center justify-center rounded-lg bg-secondary text-secondary-foreground">
                      <Icon className="size-5" aria-hidden="true" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-semibold">
                        {club.name}
                      </span>
                      <span className="mt-1 block text-xs text-muted-foreground sm:text-sm">
                        {club.privacy} · {club.cycle}
                      </span>
                    </span>
                    <ChevronRight
                      className="size-5 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5"
                      aria-hidden="true"
                    />
                  </Link>
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="mt-4 rounded-xl border border-dashed border-border bg-card p-5 text-center text-sm text-muted-foreground">
            Nenhum clube discutindo esta obra ainda
          </p>
        )}
        <Link
          to="/clubs/new"
          search={{ mediaId: media.id }}
          className={buttonVariants({
            variant: 'outline',
            className: 'mt-4 h-11 w-full',
          })}
        >
          <Plus aria-hidden="true" /> Criar clube para esta obra
        </Link>
      </section>

      <section aria-labelledby="reviews-title">
        <h2 id="reviews-title" className="font-serif text-xl font-semibold">
          Reviews
        </h2>
        {media.reviews.length > 0 ? (
          <div className="mt-4 space-y-3">
            {media.reviews.map((review) =>
              review.spoiler ? (
                <SpoilerReview
                  key={review.id}
                  author={review.author}
                  rating={review.rating}
                  text={review.text}
                />
              ) : (
                <article
                  key={review.id}
                  className="rounded-xl border border-border bg-card p-4"
                >
                  <div className="flex items-center justify-between gap-3">
                    <h3 className="text-sm font-semibold">
                      {review.author} · {review.rating} de 5
                    </h3>
                    <Star
                      className="size-4 fill-primary text-primary"
                      aria-hidden="true"
                    />
                  </div>
                  <p className="mt-3 text-sm leading-6 text-muted-foreground">
                    {review.text}
                  </p>
                </article>
              ),
            )}
          </div>
        ) : (
          <p className="mt-4 rounded-xl border border-dashed border-border bg-card p-5 text-center text-sm text-muted-foreground">
            Nenhuma review ainda. Que tal compartilhar sua experiência?
          </p>
        )}
      </section>

      <Modal
        open={reviewOpen}
        onOpenChange={setReviewOpen}
        title={`Avaliar ${media.title}`}
        description="Exemplo: esta avaliação não será publicada nem salva."
      >
        <form onSubmit={submitReview} className="space-y-5">
          <div>
            <p className="text-sm font-medium">Sua nota</p>
            <div
              role="radiogroup"
              aria-label="Sua nota"
              className="mt-2 flex gap-2"
            >
              {[1, 2, 3, 4, 5].map((value) => (
                <button
                  key={value}
                  type="button"
                  role="radio"
                  aria-checked={rating === value}
                  aria-label={`${value} de 5`}
                  onClick={() => setRating(value)}
                  className="rounded-md p-1 text-muted-foreground transition-colors hover:text-primary focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <Star
                    className={
                      value <= rating
                        ? 'size-7 fill-primary text-primary'
                        : 'size-7'
                    }
                    aria-hidden="true"
                  />
                </button>
              ))}
            </div>
          </div>
          <Textarea
            label="Sua review (opcional)"
            value={reviewText}
            onChange={(event) => setReviewText(event.target.value)}
            placeholder="O que esta história despertou em você?"
          />
          <label
            htmlFor="review-spoiler"
            className="flex cursor-pointer items-center gap-2 text-sm"
          >
            <Checkbox
              id="review-spoiler"
              checked={containsSpoiler}
              onCheckedChange={(checked) =>
                setContainsSpoiler(checked === true)
              }
            />
            Minha review contém spoilers
          </label>
          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setReviewOpen(false)}
            >
              Cancelar
            </Button>
            <Button type="submit" disabled={!rating}>
              Concluir avaliação
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

function MediaCover({
  src,
  title,
  kind,
}: {
  src: string;
  title: string;
  kind: MediaKind;
}) {
  const [failed, setFailed] = useState(false);
  const Icon = KIND_ICON[kind];
  return (
    <div className="aspect-[2/3] w-24 shrink-0 overflow-hidden rounded-lg border border-border bg-muted sm:w-32 md:w-40">
      {failed ? (
        <div className="flex h-full flex-col items-center justify-center gap-2 p-2 text-center text-muted-foreground">
          <Icon className="size-7" aria-hidden="true" />
          <span className="text-xs font-medium">{title}</span>
          <span className="text-[10px]">Sem capa</span>
        </div>
      ) : (
        <img
          src={src}
          alt={`Capa de ${title}`}
          onError={() => setFailed(true)}
          className="h-full w-full object-cover"
        />
      )}
    </div>
  );
}
