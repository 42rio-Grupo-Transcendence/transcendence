import { createFileRoute, Link } from '@tanstack/react-router';
import { ChevronRight, MailCheck, Plus, Compass, Users } from 'lucide-react';
import { toast } from 'sonner';
import { z } from 'zod';
import { useMyClubs } from '@/components/app/my-clubs-context';
import { Badge } from '@/components/ui/badge';
import { Button, buttonVariants } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { cn } from '@/lib/utils';
import type { MyClub } from '@/lib/my-clubs';

export const Route = createFileRoute('/clubs_')({
  validateSearch: z.object({ tab: z.string().optional() }),
  head: () => ({
    meta: [
      { title: 'Meus clubes · CommonRoom' },
      {
        name: 'description',
        content:
          'Seus clubes de histórias, convites recebidos e pedidos em andamento.',
      },
      { property: 'og:title', content: 'Meus clubes · CommonRoom' },
      {
        property: 'og:description',
        content: 'Encontre suas comunidades e acompanhe seus convites.',
      },
      { property: 'og:type', content: 'website' },
      { name: 'twitter:card', content: 'summary' },
    ],
  }),
  component: MyClubsPage,
});

function ClubRow({ club }: { club: MyClub }) {
  return (
    <Link
      to="/clubs/$id"
      params={{ id: club.id }}
      search={{
        view: club.view,
        ...(club.requested ? { requested: true } : {}),
      }}
      className="group flex items-center gap-3 rounded-xl border border-border bg-card p-3.5 transition-colors hover:border-primary/60 hover:bg-primary/10 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring sm:gap-4 sm:p-4"
    >
      <img
        src={club.image}
        alt=""
        width={56}
        height={56}
        className="size-14 shrink-0 rounded-xl border border-border object-cover"
      />
      <span className="min-w-0 flex-1">
        <span className="block font-semibold leading-snug">{club.name}</span>
        <span className="mt-1 block text-xs leading-relaxed text-muted-foreground sm:text-sm">
          {club.subtitle}
        </span>
      </span>
      {club.badge ? (
        <Badge
          variant={club.badge === 'Dono' ? 'default' : 'outline'}
          className={cn(
            'shrink-0 px-2 text-[10px]',
            club.badge === 'Pendente' &&
              'border-border bg-background text-muted-foreground',
          )}
        >
          {club.badge}
        </Badge>
      ) : (
        <ChevronRight
          aria-hidden="true"
          className="size-4 shrink-0 text-muted-foreground group-hover:text-foreground"
        />
      )}
    </Link>
  );
}

function MyClubsPage() {
  const { clubs, invites, acceptInvite, declineInvite } = useMyClubs();
  const { tab } = Route.useSearch();
  const navigate = Route.useNavigate();
  const active = tab === 'pending' ? 'pending' : 'mine';
  const pendingRequests = clubs.filter((club) => club.requested);
  const pill =
    'rounded-full border border-border bg-card px-3.5 py-2 text-xs shadow-none data-[state=active]:border-primary data-[state=active]:bg-primary data-[state=active]:text-primary-foreground data-[state=active]:shadow-none';

  return (
    <div className="mx-auto max-w-3xl px-4 py-5 md:px-8 md:py-8">
      <h1 className="mb-6 hidden font-serif text-3xl font-semibold md:block">
        Clubes
      </h1>
      <Tabs
        value={active}
        onValueChange={(value) =>
          void navigate({
            search: { tab: value === 'pending' ? 'pending' : undefined },
            replace: true,
          })
        }
      >
        <TabsList
          aria-label="Listas de clubes"
          className="mb-5 h-auto w-full justify-start gap-2 bg-transparent p-0"
        >
          <TabsTrigger value="mine" className={pill}>
            Meus clubes
          </TabsTrigger>
          <TabsTrigger value="pending" className={pill}>
            Pedidos pendentes ({invites.length})
          </TabsTrigger>
        </TabsList>
        <TabsContent value="mine" className="mt-0 space-y-3">
          {clubs.length ? (
            clubs.map((club) => <ClubRow key={club.id} club={club} />)
          ) : (
            <div className="rounded-xl border border-dashed border-border p-8 text-center">
              <Users
                aria-hidden="true"
                className="mx-auto mb-3 size-8 text-primary"
              />
              <p className="text-sm leading-6 text-muted-foreground">
                Você ainda não participa de nenhum clube. Crie o seu ou explore
                comunidades ativas.
              </p>
            </div>
          )}
        </TabsContent>
        <TabsContent value="pending" className="mt-0 space-y-4">
          {invites.map(({ club, invitedBy }) => (
            <article
              key={club.id}
              aria-label={`Convite para ${club.name}`}
              className="rounded-xl border border-border bg-card p-4"
            >
              <div className="flex items-center gap-3">
                <img
                  src={club.image}
                  alt=""
                  width={56}
                  height={56}
                  className="size-14 shrink-0 rounded-xl border border-border object-cover"
                />
                <div className="min-w-0">
                  <h2 className="font-semibold">{club.name}</h2>
                  <p className="mt-1 text-xs leading-relaxed text-muted-foreground sm:text-sm">
                    {invitedBy} convidou você para participar · Clube por
                    convite
                  </p>
                </div>
              </div>
              <div className="mt-4 grid grid-cols-2 gap-3">
                <Button
                  variant="outline"
                  onClick={() => {
                    declineInvite(club.id);
                    toast('Convite recusado (exemplo)');
                  }}
                >
                  Recusar
                </Button>
                <Button
                  onClick={() => {
                    acceptInvite(club.id);
                    toast.success(`Você entrou no ${club.name}!`);
                  }}
                >
                  Aceitar
                </Button>
              </div>
            </article>
          ))}
          {!invites.length && (
            <div className="rounded-xl border border-dashed border-border p-6 text-center">
              <MailCheck
                aria-hidden="true"
                className="mx-auto mb-3 size-7 text-primary"
              />
              <p className="text-sm text-muted-foreground">
                Você não tem convites pendentes.
              </p>
            </div>
          )}
          {pendingRequests.length > 0 && (
            <section aria-labelledby="sent-requests">
              <h2 id="sent-requests" className="mb-3 text-sm font-semibold">
                Solicitações enviadas
              </h2>
              <div className="space-y-3">
                {pendingRequests.map((club) => (
                  <ClubRow key={club.id} club={club} />
                ))}
              </div>
            </section>
          )}
        </TabsContent>
      </Tabs>
      <div className="mt-5 space-y-3">
        <Link to="/clubs/new" className={cn(buttonVariants(), 'h-11 w-full')}>
          <Plus aria-hidden="true" />
          Criar clube
        </Link>
        <Link
          to="/search"
          search={{ type: 'clubes' }}
          className={cn(buttonVariants({ variant: 'outline' }), 'h-11 w-full')}
        >
          <Compass aria-hidden="true" />
          Descobrir clubes
        </Link>
      </div>
      <p className="mt-5 text-xs leading-relaxed text-muted-foreground">
        Demonstração: convites e participação não são salvos ao recarregar a
        página.
      </p>
    </div>
  );
}
