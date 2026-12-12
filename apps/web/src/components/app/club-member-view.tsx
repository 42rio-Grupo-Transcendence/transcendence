import { useState } from 'react';
import { useProgress } from '@/components/app/progress-context';
import { progressPercent } from '@/lib/cycle-data';
import { Link } from '@tanstack/react-router';
import * as Tabs from '@radix-ui/react-tabs';
import {
  BarChart3,
  ChevronRight,
  History,
  MessageSquare,
  Settings,
  Sparkles,
} from 'lucide-react';
import { toast } from 'sonner';
import { Button, buttonVariants } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import {
  MEMBER_OVERVIEW,
  PRIVACY_LABEL,
  canOpenFirstCycle,
  clubInvitationText,
  firstCycleText,
  membersLabel,
  onlineLabel,
  type ClubDetail,
  type ClubRole,
} from '@/lib/club-data';
import { referenceMedia } from '@/lib/create-club-rules';
import { ClubInviteDialog } from '@/components/app/club-invite-dialog';

const TABS = [
  { value: 'overview', label: 'Visão geral' },
  { value: 'discussions', label: 'Discussões', code: 'CLB-07' },
  { value: 'chat', label: 'Chat', code: 'CLB-11' },
  { value: 'polls', label: 'Polls', code: 'CLB-10' },
  { value: 'members', label: 'Membros', code: 'CLB-05' },
] as const;

type TabValue = (typeof TABS)[number]['value'];

const card =
  'flex w-full items-center gap-3 rounded-xl border border-border bg-card p-4 text-left shadow-sm transition-colors hover:border-primary focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring';

export function ClubMemberView({
  club,
  role,
  tab,
  onTab,
  owner = false,
  referenceMediaId = '',
  newlyCreated = false,
}: {
  club: ClubDetail;
  role: Exclude<ClubRole, 'visitor'>;
  tab: TabValue;
  onTab: (t: TabValue) => void;
  owner?: boolean;
  referenceMediaId?: string;
  newlyCreated?: boolean;
}) {
  const o = MEMBER_OVERVIEW;
  const { values } = useProgress();
  const [inviteOpen, setInviteOpen] = useState(false);
  const sharedChapter = club.cycle
    ? values[`${club.id}/${club.cycle.mediaId}`]
    : undefined;
  const chapter = sharedChapter ?? o.chapter;
  const percent =
    sharedChapter === undefined
      ? o.progressPct
      : progressPercent(sharedChapter, 25);
  const ownerEmpty = owner && club.cycle === null;
  const media = referenceMedia(referenceMediaId);
  const iconBtn =
    'inline-flex size-9 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-primary/15 hover:text-foreground focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring';

  return (
    <div className="space-y-6">
      <section aria-labelledby="club-title" className="flex items-center gap-4">
        <img
          src={club.image}
          alt={`Imagem do clube ${club.name}`}
          width={80}
          height={80}
          className="size-16 shrink-0 rounded-2xl border border-border object-cover sm:size-20"
        />
        <div className="min-w-0 flex-1">
          <h1
            id="club-title"
            className="break-words font-serif text-2xl font-semibold sm:text-3xl"
          >
            {club.name}
          </h1>
          {ownerEmpty ? (
            <p className="mt-1 text-sm text-muted-foreground">
              {[
                PRIVACY_LABEL[club.privacy],
                club.language,
                membersLabel(club.members),
              ].join(' · ')}
            </p>
          ) : (
            <p className="mt-1 flex items-center gap-1.5 text-sm text-muted-foreground">
              {role === 'moderator' ? 'Você é moderador' : 'Você é membro'} ·
              <span
                aria-hidden="true"
                className="size-2 rounded-full bg-success"
              />
              {onlineLabel(newlyCreated ? 1 : o.online)}
            </p>
          )}
        </div>
        {role === 'moderator' && !ownerEmpty && (
          <button
            type="button"
            aria-label="Histórico do clube"
            className={iconBtn}
            onClick={() => toast('Histórico ainda é um exemplo')}
          >
            <History className="size-5" aria-hidden="true" />
          </button>
        )}
      </section>

      {newlyCreated && !ownerEmpty && (
        <section
          aria-label="Sobre o clube"
          className="space-y-3 rounded-xl border border-border bg-card p-4"
        >
          <p className="text-xs text-muted-foreground">
            {PRIVACY_LABEL[club.privacy]} · {club.language} ·{' '}
            {membersLabel(club.members)}
          </p>
          <p className="whitespace-pre-wrap break-words text-sm leading-6">
            {club.description}
          </p>
          <h2 className="text-sm font-semibold">Regras</h2>
          <ul className="space-y-1 text-sm text-muted-foreground">
            {club.rules.map((rule, index) => (
              <li key={index} className="whitespace-pre-wrap break-words">
                {rule}
              </li>
            ))}
          </ul>
          <p className="text-xs text-muted-foreground">
            Clube demonstrativo: desaparece ao recarregar.
          </p>
        </section>
      )}

      <Tabs.Root value={tab} onValueChange={(v) => onTab(v as TabValue)}>
        <div className="-mx-4 flex items-center border-b border-border px-4 md:mx-0 md:px-0">
          <Tabs.List
            aria-label="Seções do clube"
            className="flex min-w-0 flex-1 gap-1 overflow-x-auto"
          >
            {TABS.map((t) => (
              <Tabs.Trigger
                key={t.value}
                value={t.value}
                className="-mb-px shrink-0 cursor-pointer border-b-2 border-transparent px-2.5 py-2 text-sm text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring data-[state=active]:border-primary data-[state=active]:font-semibold data-[state=active]:text-foreground"
              >
                {t.label}
              </Tabs.Trigger>
            ))}
          </Tabs.List>
          {role === 'moderator' && (
            <Link
              to="/clubs/$id/settings"
              params={{ id: club.id }}
              aria-label="Configurações do clube"
              className={cn(iconBtn, 'ml-1 shrink-0')}
            >
              <Settings className="size-4" aria-hidden="true" />
            </Link>
          )}
        </div>

        <Tabs.Content
          value="overview"
          className="mt-6 space-y-7 focus-visible:outline-hidden"
        >
          {club.cycle ? (
            <section aria-labelledby="cycle-title">
              <h2 id="cycle-title" className="font-serif text-xl font-semibold">
                Ciclo atual
              </h2>
              <div className="mt-3 space-y-4 rounded-xl border border-border bg-card p-4 shadow-md">
                <div className="flex gap-4">
                  <img
                    src={club.cycle.cover}
                    alt={`Capa de ${club.cycle.title}`}
                    width={64}
                    height={96}
                    className="h-24 w-16 shrink-0 rounded-md object-cover"
                  />
                  <div className="min-w-0 space-y-1">
                    <p className="font-semibold">{club.cycle.title}</p>
                    <p className="text-sm text-muted-foreground">
                      Você participa · Cap. {chapter}
                    </p>
                    <p className="text-sm text-muted-foreground">
                      Fim do ciclo: {club.cycle.endsOn}
                    </p>
                  </div>
                </div>
                <div
                  role="progressbar"
                  aria-label="Seu progresso no ciclo"
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={percent}
                  className="h-2 overflow-hidden rounded-full bg-border"
                >
                  <div
                    className="h-full rounded-full bg-primary"
                    style={{ width: `${percent}%` }}
                  />
                </div>
                <Link
                  to="/clubs/$id/cycles/$cid"
                  params={{ id: club.id, cid: club.cycle.mediaId }}
                  className={cn(buttonVariants(), 'h-11 w-full')}
                >
                  Abrir ciclo
                </Link>
              </div>
            </section>
          ) : ownerEmpty ? (
            <section aria-labelledby="empty-cycle-title">
              <div className="space-y-4 rounded-xl border border-dashed border-primary/60 bg-card p-4 shadow-sm">
                <div className="flex items-center gap-3">
                  {media && (
                    <img
                      src={media.cover}
                      alt={`Capa de ${media.title}`}
                      width={48}
                      height={72}
                      className="h-[72px] w-12 shrink-0 rounded-md border border-border object-cover"
                    />
                  )}
                  <div className="min-w-0">
                    <h2
                      id="empty-cycle-title"
                      className="font-serif text-xl font-semibold"
                    >
                      Nenhum ciclo ainda
                    </h2>
                    <p className="mt-1 text-sm leading-5 text-muted-foreground">
                      {firstCycleText(media?.title)}
                    </p>
                  </div>
                </div>
                {canOpenFirstCycle(club, role) && (
                  <Link
                    to="/clubs/$id/cycles/new"
                    params={{ id: club.id }}
                    search={
                      referenceMediaId ? { mediaId: referenceMediaId } : {}
                    }
                    className={cn(buttonVariants(), 'h-11 w-full')}
                  >
                    Abrir primeiro ciclo
                  </Link>
                )}
              </div>
            </section>
          ) : (
            <section aria-labelledby="cycle-title">
              <h2 id="cycle-title" className="font-serif text-xl font-semibold">
                Ciclo atual
              </h2>
              <div className="mt-3 space-y-3 rounded-xl border border-dashed border-border bg-card p-5 text-center">
                <Sparkles
                  className="mx-auto size-6 text-primary"
                  aria-hidden="true"
                />
                <p className="text-sm text-muted-foreground">
                  Este clube ainda não tem um ciclo ativo.
                </p>
                {canOpenFirstCycle(club, role) && (
                  <Link
                    to="/clubs/$id/cycles/new"
                    params={{ id: club.id }}
                    search={
                      referenceMediaId ? { mediaId: referenceMediaId } : {}
                    }
                    className={buttonVariants()}
                  >
                    Abrir primeiro ciclo
                  </Link>
                )}
              </div>
            </section>
          )}

          {ownerEmpty ? (
            <>
              <section aria-labelledby="invite-title">
                <h2
                  id="invite-title"
                  className="font-serif text-xl font-semibold"
                >
                  Convide pessoas
                </h2>
                <div className="mt-3 space-y-4 rounded-xl border border-border bg-card p-4">
                  <p className="text-sm leading-6 text-muted-foreground">
                    {clubInvitationText(club.privacy)}
                  </p>
                  <Button
                    type="button"
                    variant="outline"
                    className="h-11 w-full"
                    onClick={() => setInviteOpen(true)}
                  >
                    Convidar amigos
                  </Button>
                </div>
              </section>

              <section aria-labelledby="discussions-title">
                <h2
                  id="discussions-title"
                  className="font-serif text-xl font-semibold"
                >
                  Discussões
                </h2>
                <p className="mt-3 rounded-xl border border-border bg-muted/60 p-4 text-sm leading-6 text-muted-foreground">
                  Sem discussões ainda. Elas aparecem aqui e nos checkpoints do
                  ciclo.
                </p>
              </section>
            </>
          ) : (
            <>
              <section aria-labelledby="chat-title">
                <h2
                  id="chat-title"
                  className="font-serif text-xl font-semibold"
                >
                  Chat geral
                </h2>
                <button
                  type="button"
                  className={`${card} mt-3`}
                  onClick={() => onTab('chat')}
                >
                  <MessageSquare
                    className="size-5 shrink-0 text-primary"
                    aria-hidden="true"
                  />
                  <span className="min-w-0 flex-1">
                    <span className="block font-semibold">
                      Sala geral · sem spoilers
                    </span>
                    <span className="block truncate text-sm text-muted-foreground">
                      {newlyCreated
                        ? 'Ainda não há mensagens. Comece uma conversa.'
                        : `${o.chatPreview.author}: ${o.chatPreview.text}`}
                    </span>
                  </span>
                  <ChevronRight
                    className="size-5 shrink-0 text-muted-foreground"
                    aria-hidden="true"
                  />
                </button>
              </section>

              <section aria-labelledby="poll-title">
                <h2
                  id="poll-title"
                  className="font-serif text-xl font-semibold"
                >
                  Poll aberta
                </h2>
                {newlyCreated ? (
                  <p className="mt-3 rounded-xl border border-dashed border-border bg-card p-4 text-sm text-muted-foreground">
                    Este clube ainda não tem uma poll aberta.
                  </p>
                ) : (
                  <button
                    type="button"
                    className={`${card} mt-3`}
                    onClick={() => onTab('polls')}
                  >
                    <BarChart3
                      className="size-5 shrink-0 text-primary"
                      aria-hidden="true"
                    />
                    <span className="min-w-0 flex-1">
                      <span className="block font-semibold">
                        {o.poll.title}
                      </span>
                      <span className="block text-sm text-muted-foreground">
                        {o.poll.votes} votos · fecha em {o.poll.closesOn}
                      </span>
                    </span>
                    <ChevronRight
                      className="size-5 shrink-0 text-muted-foreground"
                      aria-hidden="true"
                    />
                  </button>
                )}
              </section>
            </>
          )}
        </Tabs.Content>

        {TABS.filter((t) => t.value !== 'overview').map((t) => (
          <Tabs.Content
            key={t.value}
            value={t.value}
            className="mt-6 focus-visible:outline-hidden"
          >
            <div className="rounded-xl border border-dashed border-border bg-card p-6 text-center text-sm text-muted-foreground">
              <p className="font-semibold text-foreground">{t.label}</p>
              <p className="mt-1">
                Esta seção ({'code' in t ? t.code : ''}) ainda será construída.
              </p>
            </div>
          </Tabs.Content>
        ))}
      </Tabs.Root>
      <ClubInviteDialog
        clubId={club.id}
        clubName={club.name}
        open={inviteOpen}
        onOpenChange={setInviteOpen}
      />
    </div>
  );
}
