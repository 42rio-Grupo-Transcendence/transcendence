import { createFileRoute, Link } from '@tanstack/react-router';
import {
  Bell,
  CheckCheck,
  MessageCircle,
  Star,
  Sun,
  UnlockKeyhole,
  Users,
} from 'lucide-react';
import { useState } from 'react';
import { useNotifications } from '@/components/app/notifications-context';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Modal } from '@/components/ui/modal';
import {
  filterNotifications,
  type AppNotification,
} from '@/lib/notifications-data';
import { cn } from '@/lib/utils';

export const Route = createFileRoute('/notifications')({
  validateSearch: (s: Record<string, unknown>): { tab?: string } =>
    typeof s['tab'] === 'string' ? { tab: s['tab'] } : {},
  head: () => ({
    meta: [
      { title: 'Notificações · CommonRoom' },
      {
        name: 'description',
        content: 'Novidades dos seus clubes, ciclos e amigos, sem spoilers.',
      },
      { property: 'og:title', content: 'Notificações · CommonRoom' },
      {
        property: 'og:description',
        content: 'Acompanhe suas novidades e escolha o que receber.',
      },
      { property: 'og:type', content: 'website' },
      { name: 'twitter:card', content: 'summary' },
    ],
  }),
  component: NotificationsPage,
});

const ICONS = {
  poll: Star,
  checkpoint: UnlockKeyhole,
  reply: MessageCircle,
  approved: Users,
  message: MessageCircle,
  schedule: Bell,
  moderation: Sun,
};
const ROW =
  'flex w-full items-start gap-3 px-4 py-4 text-left transition-colors hover:bg-primary/15 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring';

function NotificationsPage() {
  const { items, unread, markRead, markAllRead } = useNotifications();
  const { tab } = Route.useSearch();
  const navigate = Route.useNavigate();
  const unreadOnly = tab === 'unread';
  const visible = filterNotifications(items, unreadOnly);
  const [unavailable, setUnavailable] = useState<AppNotification | null>(null);

  const content = (item: AppNotification) => {
    const Icon = ICONS[item.kind];
    return (
      <>
        <span className="flex size-10 shrink-0 items-center justify-center rounded-full border border-border bg-background text-foreground">
          <Icon className="size-4" aria-hidden />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-sm leading-6">
            {item.before}
            <strong className="font-semibold">{item.emphasis}</strong>
            {item.after}
          </span>
          <span className="mt-0.5 block text-xs text-muted-foreground">
            {item.time}
          </span>
        </span>
        {!item.read && (
          <span
            aria-label="Não lida"
            className="mt-2 size-2 shrink-0 rounded-full bg-primary"
          />
        )}
      </>
    );
  };
  const row = (item: AppNotification) => {
    const className = cn(ROW, !item.read && 'bg-primary/10');
    const onClick = () => markRead(item.id);
    if (item.kind === 'checkpoint' || item.kind === 'schedule')
      return (
        <Link
          to="/clubs/$id/cycles/$cid"
          params={{ id: 'sci-fi-after-dark', cid: 'duna' }}
          className={className}
          onClick={onClick}
        >
          {content(item)}
        </Link>
      );
    if (item.kind === 'approved')
      return (
        <Link
          to="/clubs/$id"
          params={{ id: 'studio-ghibli-club' }}
          search={{ view: 'member' }}
          className={className}
          onClick={onClick}
        >
          {content(item)}
        </Link>
      );
    if (item.kind === 'message')
      return (
        <Link to="/messages" className={className} onClick={onClick}>
          {content(item)}
        </Link>
      );
    return (
      <button
        type="button"
        className={className}
        onClick={() => {
          onClick();
          setUnavailable(item);
        }}
      >
        {content(item)}
      </button>
    );
  };

  return (
    <div className="mx-auto max-w-3xl px-4 py-6 md:px-8 md:py-10">
      <h1 className="sr-only">Notificações</h1>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <Tabs
          value={unreadOnly ? 'unread' : 'all'}
          onValueChange={(value) => {
            void navigate({
              to: '.',
              search: value === 'unread' ? { tab: 'unread' } : {},
              replace: true,
              resetScroll: false,
            });
          }}
        >
          <TabsList
            aria-label="Filtrar notificações"
            className="h-auto gap-1 bg-transparent p-0"
          >
            <TabsTrigger
              value="all"
              className="rounded-full border border-border px-4 py-2 data-[state=active]:bg-foreground data-[state=active]:text-background"
            >
              Todas
            </TabsTrigger>
            <TabsTrigger
              value="unread"
              className="rounded-full border border-border px-4 py-2 data-[state=active]:bg-foreground data-[state=active]:text-background"
            >
              Não lidas ({unread})
            </TabsTrigger>
          </TabsList>
        </Tabs>
        <button
          type="button"
          onClick={markAllRead}
          disabled={unread === 0}
          className="rounded-sm text-xs font-medium underline underline-offset-4 hover:text-accent focus-visible:ring-2 focus-visible:ring-ring disabled:text-muted-foreground disabled:no-underline dark:hover:text-primary"
        >
          Marcar todas como lidas
        </button>
      </div>
      {visible.length === 0 ? (
        <div
          role="status"
          className="rounded-xl border border-border bg-card px-6 py-12 text-center"
        >
          <CheckCheck
            className="mx-auto mb-3 size-8 text-primary"
            aria-hidden
          />
          <p className="text-sm">
            Tudo em dia! Você não tem notificações não lidas.
          </p>
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border border-border bg-card shadow-sm">
          {(['HOJE', 'ESTA SEMANA'] as const).map((period) => {
            const group = visible.filter((item) => item.period === period);
            return (
              group.length > 0 && (
                <section key={period} aria-label={period}>
                  <h2 className="border-b border-border px-4 py-3 text-[11px] font-medium tracking-wider text-muted-foreground">
                    {period}
                  </h2>
                  <ul className="divide-y divide-border">
                    {group.map((item) => (
                      <li key={item.id}>{row(item)}</li>
                    ))}
                  </ul>
                </section>
              )
            );
          })}
        </div>
      )}
      <p className="mt-5 text-xs leading-5 text-muted-foreground">
        Notificações nunca mostram trechos com spoiler. Escolha o que receber em{' '}
        <Link
          to="/settings"
          className="font-medium underline underline-offset-4 hover:text-foreground"
        >
          Configurações
        </Link>
        .
      </p>
      <p className="mt-2 text-[11px] text-muted-foreground">
        Exemplo: a leitura é mantida apenas nesta sessão e reinicia ao
        recarregar.
      </p>
      <Modal
        open={unavailable !== null}
        onOpenChange={(open) => {
          if (!open) setUnavailable(null);
        }}
        title="Contexto ainda não disponível"
        description="A notificação foi marcada como lida. Esta é uma demonstração; a tela correspondente ainda não foi criada."
      >
        <p className="text-sm text-muted-foreground">
          {unavailable?.kind === 'poll'
            ? 'A página de polls (CLB-10) ainda está em preparação.'
            : 'O detalhe da discussão e os avisos de moderação (PRG-03) ainda estão em preparação.'}
        </p>
      </Modal>
    </div>
  );
}
