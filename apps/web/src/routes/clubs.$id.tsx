import { createFileRoute, Link, useRouter } from '@tanstack/react-router';
import { useState } from 'react';
import {
  ArrowLeft,
  Check,
  Clock,
  LockKeyhole,
  MessageCircle,
  PenSquare,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import {
  CLUB_PREVIEWS,
  PRIVACY_LABEL,
  ROLE_LABEL,
  canPreviewDiscussions,
  getClubDetail,
  membersLabel,
  type ClubDetail,
  type ClubRole,
} from '@/lib/club-data';
import { ClubMemberView } from '@/components/app/club-member-view';
import { useMyClubs } from '@/components/app/my-clubs-context';
import { cn } from '@/lib/utils';

export const Route = createFileRoute('/clubs/$id')({
  validateSearch: (
    s: Record<string, unknown>,
  ): { view?: ClubRole; requested?: boolean } => ({
    ...(s['view'] === 'member' ||
    s['view'] === 'moderator' ||
    s['view'] === 'visitor'
      ? { view: s['view'] }
      : {}),
    ...(s['requested'] === true ? { requested: true } : {}),
  }),
  head: ({ params }) => {
    const club = getClubDetail(params.id);
    const description = params.id.startsWith('novo-')
      ? 'Clube criado nesta sessão demonstrativa do CommonRoom.'
      : club.description;
    const title = params.id.startsWith('novo-')
      ? 'Novo clube · CommonRoom'
      : `${club.name} · CommonRoom`;
    return {
      meta: [
        { title },
        { name: 'description', content: description },
        { property: 'og:title', content: title },
        { property: 'og:description', content: description },
        { property: 'og:type', content: 'website' },
        { name: 'twitter:card', content: 'summary' },
      ],
    };
  },
  component: ClubPage,
});

function ClubPage() {
  const { id } = Route.useParams();
  const { view, requested: initialRequested } = Route.useSearch();
  const { clubs } = useMyClubs();
  const listedClub = clubs.find((item) => item.id === id);
  const club = listedClub?.detail ?? getClubDetail(id);
  const router = useRouter();
  // Demo state keyed by club so switching previews resets it.
  const [roleState, setRoleState] = useState<{ club: string; role: ClubRole }>({
    club: '',
    role: 'visitor',
  });
  const [requested, setRequested] = useState<string | null>(null);
  const [dismissedBanner, setDismissedBanner] = useState<string | null>(null);
  const [tab, setTab] = useState<
    'overview' | 'discussions' | 'chat' | 'polls' | 'members'
  >('overview');
  const role: ClubRole =
    roleState.club === club.id
      ? roleState.role
      : (view ?? listedClub?.view ?? 'visitor');
  const setRole = (r: ClubRole) => {
    setRoleState({ club: club.id, role: r });
    setTab('overview');
  };
  const isMember = role !== 'visitor';
  const isCreatedClub = !!listedClub?.detail;
  const ownerEmpty = listedClub?.badge === 'Dono' && club.cycle === null;

  const goBack = () => {
    const cameFromApp =
      document.referrer &&
      new URL(document.referrer).origin === window.location.origin;
    if (router.history.canGoBack() || cameFromApp) router.history.back();
    else window.location.assign('/clubs');
  };

  const join = () => {
    setRole('member');
    toast.success(`Você entrou no ${club.name}!`);
  };

  if (id.startsWith('novo-') && !listedClub?.detail)
    return (
      <div className="mx-auto max-w-2xl space-y-4 px-4 py-8">
        <h1 className="font-serif text-2xl font-semibold">
          Clube demonstrativo indisponível
        </h1>
        <p className="text-sm text-muted-foreground">
          Este clube existia apenas durante a navegação anterior. Crie um novo
          exemplo para continuar.
        </p>
        <Link to="/clubs/new" className="text-sm underline">
          Criar novo clube
        </Link>
      </div>
    );

  return (
    <div className="mx-auto max-w-3xl space-y-8 px-4 py-5 md:px-8 md:py-8">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={goBack}
          className="hidden items-center gap-1 rounded-md px-2 py-1 text-sm text-muted-foreground transition-colors hover:bg-primary/15 hover:text-foreground focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring md:inline-flex"
        >
          <ArrowLeft className="size-4" aria-hidden="true" /> Voltar
        </button>
        <nav
          aria-label="Pré-visualizar tipo de clube (exemplo)"
          className="ml-auto flex items-center gap-1 rounded-full border border-border bg-card p-1 text-xs"
        >
          <span className="px-2 text-muted-foreground">Exemplo:</span>
          {CLUB_PREVIEWS.map((p) => (
            <Link
              key={p.id}
              to="/clubs/$id"
              params={{ id: p.id }}
              search={{ view: 'visitor' }}
              aria-current={p.id === club.id ? 'page' : undefined}
              className={cn(
                'shrink-0 rounded-full px-2.5 py-1 transition-colors hover:bg-primary/15',
                p.id === club.id
                  ? 'bg-primary/20 font-semibold text-accent dark:text-primary'
                  : 'text-muted-foreground',
              )}
            >
              {
                { public: 'Público', private: 'Privado', invite: 'Convite' }[
                  p.privacy
                ]
              }
            </Link>
          ))}
        </nav>
      </div>

      <div
        role="group"
        aria-label="Visão de exemplo"
        className="flex w-fit max-w-full items-center gap-1 overflow-x-auto rounded-full border border-border bg-card p-1 text-xs"
      >
        <span className="px-2 text-muted-foreground">Visão:</span>
        {(Object.keys(ROLE_LABEL) as ClubRole[]).map((r) => (
          <button
            key={r}
            type="button"
            aria-pressed={role === r}
            onClick={() => setRole(r)}
            className={cn(
              'shrink-0 rounded-full px-2.5 py-1 transition-colors hover:bg-primary/15',
              role === r
                ? 'bg-primary/20 font-semibold text-accent dark:text-primary'
                : 'text-muted-foreground',
            )}
          >
            {ownerEmpty && r === 'moderator'
              ? 'Dono (novo clube)'
              : ROLE_LABEL[r]}
          </button>
        ))}
      </div>

      {isMember ? (
        <>
          {isCreatedClub &&
            role === 'moderator' &&
            dismissedBanner !== club.id && (
              <div
                role="status"
                className="flex items-center gap-3 rounded-lg bg-foreground px-4 py-3 text-sm font-medium text-background"
              >
                <span className="min-w-0 flex-1">
                  Clube criado. Você é o dono.
                </span>
                <button
                  type="button"
                  aria-label="Dispensar confirmação"
                  onClick={() => setDismissedBanner(club.id)}
                  className="flex size-8 shrink-0 items-center justify-center rounded-md transition-colors hover:bg-background/15 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-background"
                >
                  <X className="size-4" aria-hidden="true" />
                </button>
              </div>
            )}
          <ClubMemberView
            club={club}
            role={role === 'moderator' ? 'moderator' : 'member'}
            tab={tab}
            onTab={setTab}
            owner={listedClub?.badge === 'Dono'}
            referenceMediaId={listedClub?.referenceMediaId ?? ''}
            newlyCreated={isCreatedClub}
          />
        </>
      ) : (
        <>
          <section aria-labelledby="club-title" className="space-y-4">
            <div className="flex items-center gap-4">
              <img
                src={club.image}
                alt=""
                width={80}
                height={80}
                className="size-16 shrink-0 rounded-2xl border border-border object-cover sm:size-20"
              />
              <div className="min-w-0">
                <h1
                  id="club-title"
                  className="break-words font-serif text-2xl font-semibold sm:text-3xl"
                >
                  {club.name}
                </h1>
                <p className="mt-1 text-sm text-muted-foreground">
                  {[
                    PRIVACY_LABEL[club.privacy],
                    club.language,
                    membersLabel(club.members + (isMember ? 1 : 0)),
                  ].join(' · ')}
                </p>
              </div>
            </div>
            <p className="text-sm leading-7 text-muted-foreground sm:text-base">
              {club.description}
            </p>
            <JoinAction
              club={club}
              isMember={isMember}
              requested={
                requested === club.id ||
                initialRequested === true ||
                listedClub?.requested === true
              }
              onJoin={join}
              onRequest={() => {
                setRequested(club.id);
                toast('Solicitação enviada (exemplo)');
              }}
            />
          </section>

          {club.cycle && (
            <section aria-labelledby="cycle-title">
              <h2 id="cycle-title" className="font-serif text-xl font-semibold">
                Ciclo atual
              </h2>
              <a
                href={`/media/${club.cycle.mediaId}`}
                className="mt-3 flex items-center gap-4 rounded-xl border border-border bg-card p-4 transition-colors hover:border-primary"
              >
                <img
                  src={club.cycle.cover}
                  alt={`Capa de ${club.cycle.title}`}
                  width={48}
                  height={72}
                  className="h-[72px] w-12 shrink-0 rounded-md object-cover"
                />
                <span className="min-w-0">
                  <span className="block font-semibold">
                    {club.cycle.title}
                  </span>
                  <span className="mt-1 block text-sm text-muted-foreground">
                    Em andamento · termina em {club.cycle.endsOn}
                  </span>
                </span>
              </a>
            </section>
          )}

          <section aria-labelledby="rules-title">
            <h2 id="rules-title" className="font-serif text-xl font-semibold">
              Regras
            </h2>
            <ul className="mt-3 space-y-2 text-sm">
              {club.rules.map((rule) => (
                <li key={rule} className="flex gap-3">
                  <span
                    aria-hidden="true"
                    className="mt-2 size-1.5 shrink-0 rounded-full bg-primary"
                  />
                  {rule}
                </li>
              ))}
            </ul>
          </section>

          <section aria-labelledby="discussions-title">
            <div className="flex items-center justify-between gap-2">
              <h2
                id="discussions-title"
                className="font-serif text-xl font-semibold"
              >
                Discussões
              </h2>
              {isMember && (
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() =>
                    toast('Nova discussão é só um exemplo por enquanto')
                  }
                >
                  <PenSquare aria-hidden="true" /> Nova discussão
                </Button>
              )}
            </div>
            {listedClub?.detail ? (
              <p className="mt-3 text-sm text-muted-foreground">
                Este clube ainda não tem discussões.
              </p>
            ) : canPreviewDiscussions(club, isMember) ? (
              <div className="mt-3 space-y-3">
                <article className="rounded-xl border border-border bg-card p-4">
                  <h3 className="font-semibold">
                    Primeiras impressões de Duna
                  </h3>
                  <p className="mt-1 flex items-center gap-1 text-sm text-muted-foreground">
                    Ana · há 2 dias ·{' '}
                    <MessageCircle className="size-3.5" aria-hidden="true" /> 14
                    respostas
                  </p>
                </article>
                {/* Locked branch never receives the spoiler's title or text. */}
                <article className="flex items-start gap-3 rounded-xl border border-dashed border-primary/60 bg-primary/5 p-4">
                  <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary/15 text-accent dark:text-primary">
                    <LockKeyhole className="size-4" aria-hidden="true" />
                  </span>
                  <div>
                    <h3 className="font-semibold">Discussão com spoiler</h3>
                    <p className="mt-1 text-sm text-muted-foreground">
                      Visível só para membros com progresso suficiente
                    </p>
                  </div>
                </article>
                {!isMember && (
                  <p className="text-sm text-muted-foreground">
                    Entre no clube para ler e comentar.
                  </p>
                )}
              </div>
            ) : (
              <div className="mt-3 flex items-center gap-3 rounded-xl border border-border bg-card p-4 text-sm text-muted-foreground">
                <LockKeyhole className="size-5 shrink-0" aria-hidden="true" />
                As discussões deste clube são visíveis apenas para membros.
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}

function JoinAction({
  club,
  isMember,
  requested,
  onJoin,
  onRequest,
}: {
  club: ClubDetail;
  isMember: boolean;
  requested: boolean;
  onJoin: () => void;
  onRequest: () => void;
}) {
  const cls = 'h-11 w-full';
  if (isMember)
    return (
      <p className="flex h-11 items-center justify-center gap-2 rounded-lg bg-primary/15 text-sm font-semibold text-accent dark:text-primary">
        <Check className="size-4" aria-hidden="true" /> Você é membro deste
        clube
      </p>
    );
  if (club.privacy === 'public')
    return (
      <Button type="button" className={cls} onClick={onJoin}>
        Entrar no clube
      </Button>
    );
  if (club.privacy === 'private')
    return requested ? (
      <div className="space-y-2">
        <Button type="button" className={cls} disabled>
          <Clock aria-hidden="true" /> Solicitação pendente
        </Button>
        <p className="text-center text-xs text-muted-foreground">
          Aguardando aprovação de um moderador
        </p>
      </div>
    ) : (
      <Button type="button" className={cls} onClick={onRequest}>
        Solicitar entrada
      </Button>
    );
  return club.invited ? (
    <Button type="button" className={cls} onClick={onJoin}>
      Aceitar convite
    </Button>
  ) : (
    <Button type="button" className={cls} disabled>
      Clube somente por convite
    </Button>
  );
}
