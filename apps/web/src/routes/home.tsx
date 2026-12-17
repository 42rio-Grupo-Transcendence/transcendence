import { createFileRoute, Link } from '@tanstack/react-router';
import { useState } from 'react';
import { BookOpen, ChevronRight, Film, Tv, Vote } from 'lucide-react';
import { toast } from 'sonner';
import { PollVoteDialog } from '@/components/app/poll-vote-dialog';
import { Badge } from '@/components/ui/badge';
import { Button, buttonVariants } from '@/components/ui/button';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { CycleProgressDialog } from '@/components/app/cycle-progress-dialog';
import {
  useProgress,
  DUNA_PROGRESS_KEY,
} from '@/components/app/progress-context';
import { getCycleDetail, progressPercent } from '@/lib/cycle-data';
import { ProgressBar } from '@/components/ui/progress-bar';
import { PREFS_KEY } from '@/lib/onboarding';
import { homeSearch, homeView, recommendationsEnabled } from '@/lib/home-state';
import { getClubDetail, membersLabel } from '@/lib/club-data';
import { pollSummary, type PollOptionId } from '@/lib/poll-data';

function readStoredPrefs(): string[] {
  try {
    const raw = sessionStorage.getItem(PREFS_KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed)
      ? parsed.filter((item): item is string => typeof item === 'string')
      : [];
  } catch {
    return [];
  }
}

export const Route = createFileRoute('/home')({
  validateSearch: homeSearch,
  head: () => ({
    meta: [
      { title: 'Início · CommonRoom' },
      {
        name: 'description',
        content: 'Seus ciclos, clubes e amigos no CommonRoom.',
      },
      { property: 'og:title', content: 'Início · CommonRoom' },
      {
        property: 'og:description',
        content:
          'Encontre histórias, clubes e amigos para começar seu próximo ciclo.',
      },
      { property: 'og:type', content: 'website' },
      { name: 'twitter:card', content: 'summary_large_image' },
    ],
  }),
  component: HomePage,
});

type Kind = 'Livro' | 'Filme' | 'Anime';
const KIND_BADGE = { Livro: 'book', Filme: 'film', Anime: 'anime' } as const;
const KIND_ICON = { Livro: BookOpen, Filme: Film, Anime: Tv } as const;

const WORKS: { id: string; title: string; kind: Kind; cover: string }[] = [
  { id: 'duna', title: 'Duna', kind: 'Livro', cover: '/images/duna.jpg' },
  {
    id: 'planetes',
    title: 'Planetes',
    kind: 'Anime',
    cover: '/images/planetes.jpg',
  },
  {
    id: 'a-chegada',
    title: 'A Chegada',
    kind: 'Filme',
    cover: '/images/chegada.jpg',
  },
  {
    id: 'neuromancer',
    title: 'Neuromancer',
    kind: 'Livro',
    cover: '/images/neuromancer.jpg',
  },
];

const TOTAL_CHAPTERS = 25;

function Cover({
  src,
  title,
  kind,
  className,
  priority = false,
}: {
  src: string;
  title: string;
  kind: Kind;
  className?: string;
  priority?: boolean;
}) {
  const [failed, setFailed] = useState(false);
  const Icon = KIND_ICON[kind];
  return (
    <div
      className={`relative aspect-[2/3] overflow-hidden rounded-lg border border-border bg-muted ${className ?? ''}`}
    >
      {failed ? (
        <div className="flex h-full flex-col items-center justify-center gap-2 p-2 text-center text-muted-foreground">
          <Icon className="size-6" />
          <span className="text-xs font-medium">{title}</span>
        </div>
      ) : (
        <img
          src={src}
          alt={`Capa de ${title}`}
          width={400}
          height={600}
          loading={priority ? 'eager' : 'lazy'}
          fetchPriority={priority ? 'high' : 'auto'}
          onError={() => setFailed(true)}
          className="h-full w-full object-cover"
        />
      )}
    </div>
  );
}

function FriendAvatar({ src, name }: { src: string; name: string }) {
  const [failed, setFailed] = useState(false);
  return (
    <span className="relative shrink-0">
      {failed ? (
        <span className="flex size-10 items-center justify-center rounded-full border border-border bg-muted font-semibold">
          {name[0]}
        </span>
      ) : (
        <img
          src={src}
          alt={name}
          onError={() => setFailed(true)}
          className="size-10 rounded-full border border-border object-cover"
        />
      )}
      <span
        aria-label="Online"
        className="absolute -bottom-0.5 -right-0.5 size-3 rounded-full border-2 border-card bg-primary"
      />
    </span>
  );
}

function SectionTitle({ children }: { children: string }) {
  return <h2 className="mb-3 font-serif text-xl font-semibold">{children}</h2>;
}

function HomePage() {
  const search = Route.useSearch();
  const { modo } = search;
  const navigate = Route.useNavigate();
  const view = homeView(search);
  const firstAccess = view === 'primeiro';
  const [prefs] = useState<string[]>(readStoredPrefs);
  const { values } = useProgress();
  const chapter = values[DUNA_PROGRESS_KEY] ?? 8;
  const cycle = getCycleDetail('sci-fi-after-dark', 'duna');
  const [open, setOpen] = useState(false);
  const [pollOpen, setPollOpen] = useState(false);
  const [pollSelection, setPollSelection] = useState<PollOptionId>('fundacao');
  const [pollVote, setPollVote] = useState<PollOptionId | null>(null);

  const personalized = recommendationsEnabled(modo, prefs);
  const percent = progressPercent(chapter, TOTAL_CHAPTERS);
  const nextCheckpoint = cycle.checkpoints.find((cp) => cp.from > chapter);

  return (
    <>
      <div className="mx-auto max-w-3xl space-y-8 px-4 py-6 md:px-8 md:py-10">
        <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
          <span>Visão:</span>
          <Tabs
            value={view}
            onValueChange={(value) => {
              if (value !== 'primeiro' && value !== 'ativo') return;
              void navigate({
                to: '.',
                search: (prev) => ({ ...prev, visao: value }),
                replace: true,
                resetScroll: false,
              });
            }}
          >
            <TabsList
              aria-label="Visão da Home · demonstração"
              className="h-8 border border-border bg-card"
            >
              <TabsTrigger value="primeiro" className="px-2 text-xs">
                Primeiro acesso
              </TabsTrigger>
              <TabsTrigger value="ativo" className="px-2 text-xs">
                Usuário ativo
              </TabsTrigger>
            </TabsList>
          </Tabs>
          <span className="text-[10px]">Exemplo</span>
        </div>
        {firstAccess ? (
          <section
            aria-labelledby="welcome-title"
            className="rounded-xl border border-primary/30 bg-primary/10 p-4 shadow-sm md:p-5"
          >
            <h1 id="welcome-title" className="font-serif text-xl font-semibold">
              Bem-vinda, Ana!
            </h1>
            <p className="mt-2 text-sm text-muted-foreground">
              Você ainda não está em nenhum ciclo. Comece por um clube ou uma
              obra.
            </p>
            <Link
              to="/search"
              search={{ type: 'clubes' }}
              className={`${buttonVariants()} mt-4 w-full`}
            >
              Encontrar um clube
            </Link>
          </section>
        ) : (
          <>
            <section>
              <SectionTitle>Continue seu ciclo</SectionTitle>
              <article className="rounded-xl border border-border bg-card p-4 shadow-sm">
                <div className="flex gap-4">
                  <Cover
                    src="/images/duna.jpg"
                    title="Duna"
                    kind="Livro"
                    priority
                    className="w-20 shrink-0 md:w-24"
                  />
                  <div className="min-w-0 flex-1 space-y-1">
                    <Link
                      to="/media/$id"
                      params={{ id: 'duna' }}
                      className="font-serif text-lg font-semibold underline-offset-4 hover:underline"
                    >
                      Duna
                    </Link>
                    <p className="text-sm text-muted-foreground">
                      Sci-Fi After Dark · Livro
                    </p>
                    <p className="text-sm">
                      Você está no Cap. {chapter} ·{' '}
                      {nextCheckpoint
                        ? `próximo checkpoint: Cap. ${nextCheckpoint.from}`
                        : 'todos os checkpoints liberados'}
                    </p>
                  </div>
                </div>
                <div className="mt-4">
                  <ProgressBar value={percent} label="Progresso de leitura" />
                </div>
                <Button
                  className="mt-4 w-full"
                  onClick={() => {
                    setOpen(true);
                  }}
                >
                  Atualizar progresso
                </Button>
              </article>
            </section>

            <section>
              <SectionTitle>Para você agora</SectionTitle>
              <button
                type="button"
                aria-haspopup="dialog"
                aria-expanded={pollOpen}
                onClick={() => {
                  setPollSelection(pollVote ?? 'fundacao');
                  setPollOpen(true);
                }}
                className="group flex w-full items-center gap-4 rounded-xl border border-primary/40 bg-card p-4 text-left transition-colors hover:border-primary hover:bg-primary/5 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
              >
                <div className="min-w-0 flex-1 space-y-2">
                  <Badge variant="book" className="uppercase tracking-wider">
                    <Vote className="size-3.5" /> Poll aberta
                  </Badge>
                  <p className="font-semibold">
                    Sci-Fi After Dark: qual o próximo título?
                  </p>
                  <p className="text-sm text-muted-foreground">
                    {pollSummary(pollVote)}
                  </p>
                </div>
                <ChevronRight className="size-5 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5" />
              </button>
            </section>

            <section>
              <SectionTitle>Amigos</SectionTitle>
              <ul className="divide-y divide-border rounded-xl border border-border bg-card">
                <li className="flex items-center gap-3 p-4">
                  <FriendAvatar src="/images/ana.jpg" name="Ana" />
                  <p className="min-w-0 flex-1 text-sm">
                    <strong>Ana</strong> concluiu <em>Neuromancer</em> e deixou
                    uma review
                    <span className="block text-xs text-muted-foreground">
                      há 2h
                    </span>
                  </p>
                </li>
                <li className="flex items-center gap-3 p-4">
                  <FriendAvatar src="/images/leo.jpg" name="Leo" />
                  <p className="min-w-0 flex-1 text-sm">
                    <strong>Leo</strong> entrou no clube{' '}
                    <em>Studio Ghibli Club</em>
                    <span className="block text-xs text-muted-foreground">
                      há 5h
                    </span>
                  </p>
                </li>
              </ul>
            </section>
          </>
        )}

        <section>
          <SectionTitle>
            {personalized
              ? 'Recomendados para você'
              : firstAccess
                ? 'Populares agora'
                : 'Populares'}
          </SectionTitle>
          {personalized && (
            <p className="-mt-2 mb-3 text-sm text-muted-foreground">
              Com base em: {prefs.join(', ')}
            </p>
          )}
          <ul className="grid grid-cols-3 gap-3 md:grid-cols-4 md:gap-4">
            {WORKS.map((w, i) => (
              <li
                key={w.id}
                className={i === 3 ? 'hidden md:block' : undefined}
              >
                <Link
                  to="/media/$id"
                  params={{ id: w.id }}
                  className="group block space-y-2"
                >
                  <Cover
                    src={w.cover}
                    title={w.title}
                    kind={w.kind}
                    priority={firstAccess && i === 0}
                    className="transition-transform group-hover:-translate-y-0.5"
                  />
                  <p className="truncate text-sm font-medium">{w.title}</p>
                  <Badge variant={KIND_BADGE[w.kind]}>{w.kind}</Badge>
                </Link>
              </li>
            ))}
          </ul>
        </section>
        {firstAccess && (
          <>
            <section>
              <SectionTitle>Clubes abertos para entrar</SectionTitle>
              <ul className="space-y-3">
                {[
                  { id: 'sci-fi-after-dark', work: 'Duna' },
                  { id: 'studio-ghibli-club', work: 'A Viagem de Chihiro' },
                ].map(({ id, work }) => {
                  const club = getClubDetail(id);
                  return (
                    <li key={id}>
                      <Link
                        to="/clubs/$id"
                        params={{ id }}
                        search={{ view: 'visitor' }}
                        className="group flex items-center gap-3 rounded-xl border border-border bg-card p-4 shadow-sm transition-colors hover:border-primary hover:bg-primary/10"
                      >
                        <img
                          src={club.image}
                          alt=""
                          width={48}
                          height={48}
                          loading="lazy"
                          className="size-12 shrink-0 rounded-lg border border-border object-cover"
                        />
                        <div className="min-w-0 flex-1">
                          <p className="font-semibold">{club.name}</p>
                          <p className="mt-1 text-xs text-muted-foreground">
                            Público · {work} · {membersLabel(club.members)}
                          </p>
                        </div>
                        <ChevronRight
                          aria-hidden
                          className="size-4 shrink-0 text-muted-foreground"
                        />
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </section>
            <section>
              <SectionTitle>Amigos</SectionTitle>
              <div className="rounded-xl border border-border bg-card p-4 shadow-sm">
                <p className="text-sm text-muted-foreground">
                  Adicione amigos para ver o que eles estão lendo e assistindo.
                </p>
                <Link
                  to="/search"
                  search={{ type: 'pessoas' }}
                  className={`${buttonVariants({ variant: 'outline' })} mt-4 w-full`}
                >
                  Buscar pessoas
                </Link>
              </div>
            </section>
          </>
        )}
      </div>

      <CycleProgressDialog open={open} onOpenChange={setOpen} cycle={cycle} />

      <PollVoteDialog
        open={pollOpen}
        onOpenChange={setPollOpen}
        selected={pollSelection}
        onSelect={setPollSelection}
        vote={pollVote}
        onVote={() => {
          setPollVote(pollSelection);
          toast.success(pollVote ? 'Voto atualizado!' : 'Voto registrado!');
        }}
      />
    </>
  );
}
