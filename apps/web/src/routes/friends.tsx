import { createFileRoute, Link } from '@tanstack/react-router';
import {
  ArrowLeft,
  MessageCircle,
  MoreHorizontal,
  Search,
  UserRound,
  UserRoundX,
} from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { useSocial } from '@/components/app/social-context';
import { UnfriendDialog } from '@/components/app/unfriend-dialog';
import { Avatar } from '@/components/ui/avatar';
import { Button, buttonVariants } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import type { Person } from '@/lib/social-data';

export const Route = createFileRoute('/friends')({
  head: () => ({
    meta: [
      { title: 'Amigos · CommonRoom' },
      {
        name: 'description',
        content:
          'Veja seus amigos, aceite pedidos e encontre pessoas no CommonRoom.',
      },
      { property: 'og:title', content: 'Amigos · CommonRoom' },
      {
        property: 'og:description',
        content:
          'Sua rede de companheiros de leitura, filmes, séries e animes.',
      },
      { property: 'og:type', content: 'website' },
      { name: 'twitter:card', content: 'summary' },
    ],
  }),
  component: FriendsPage,
});

function FriendsPage() {
  const { friends, requests, sent, acceptRequest, declineRequest, unfriend } =
    useSocial();
  const [tab, setTab] = useState('friends');
  const [selected, setSelected] = useState<Person | null>(null);
  const caio = requests.find((request) => request.id === 'caio');

  const accept = (person: Person) => {
    acceptRequest(person.id);
    toast.success(`${person.name} agora é seu amigo`);
  };

  const decline = (person: Person) => {
    declineRequest(person.id);
    toast(`Pedido de ${person.name} recusado`);
  };

  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-5 md:px-8 md:py-8">
      <Link
        to="/u/$username"
        params={{ username: 'me' }}
        className="mb-5 hidden w-fit items-center gap-1 rounded-md px-2 py-1 text-sm text-muted-foreground transition-colors hover:bg-primary/15 hover:text-foreground focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring md:inline-flex"
      >
        <ArrowLeft className="size-4" aria-hidden="true" /> Perfil
      </Link>
      <h1 className="hidden font-serif text-3xl font-semibold md:mb-6 md:block">
        Amigos
      </h1>

      <Tabs value={tab} onValueChange={setTab}>
        <TabsList
          aria-label="Amizades"
          className="grid h-auto w-full grid-cols-3 gap-1 bg-transparent p-0"
        >
          <TabsTrigger
            value="friends"
            className="rounded-full data-[state=active]:bg-secondary data-[state=active]:text-secondary-foreground"
          >
            Amigos ({friends.length})
          </TabsTrigger>
          <TabsTrigger
            value="requests"
            className="rounded-full data-[state=active]:bg-secondary data-[state=active]:text-secondary-foreground"
          >
            Pedidos ({requests.length})
          </TabsTrigger>
          <TabsTrigger
            value="sent"
            className="rounded-full data-[state=active]:bg-secondary data-[state=active]:text-secondary-foreground"
          >
            Enviados{sent.length > 0 ? ` (${sent.length})` : ''}
          </TabsTrigger>
        </TabsList>

        <TabsContent value="friends" className="mt-5 space-y-4">
          {caio && (
            <RequestCard
              person={caio}
              onAccept={() => accept(caio)}
              onDecline={() => decline(caio)}
            />
          )}
          <section aria-labelledby="friend-list-title">
            <h2 id="friend-list-title" className="sr-only">
              Lista de amigos
            </h2>
            {friends.length > 0 ? (
              <ul className="divide-y divide-border overflow-hidden rounded-xl border border-border bg-card">
                {friends.map((friend) => (
                  <FriendRow
                    key={friend.id}
                    friend={friend}
                    onUnfriend={() => setSelected(friend)}
                  />
                ))}
              </ul>
            ) : (
              <EmptyState
                title="Você ainda não tem amigos"
                text="Encontre pessoas com histórias em comum para começar."
              />
            )}
          </section>
        </TabsContent>

        <TabsContent value="requests" className="mt-5 space-y-3">
          {requests.length > 0 ? (
            requests.map((request) => (
              <RequestCard
                key={request.id}
                person={request}
                onAccept={() => accept(request)}
                onDecline={() => decline(request)}
              />
            ))
          ) : (
            <EmptyState
              title="Nenhum pedido pendente"
              text="Quando alguém quiser ser seu amigo, o pedido aparece aqui."
            />
          )}
        </TabsContent>

        <TabsContent value="sent" className="mt-5">
          {sent.length > 0 ? (
            <ul className="divide-y divide-border rounded-xl border border-border bg-card">
              {sent.map((person) => (
                <li key={person.id} className="flex items-center gap-3 p-4">
                  <Avatar name={person.fullName} src={person.avatar} />
                  <div>
                    <p className="text-sm font-medium">{person.name}</p>
                    <p className="text-xs text-muted-foreground">
                      Pedido enviado
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState
              title="Nenhum pedido enviado"
              text="Convites que você enviar para outras pessoas aparecem aqui."
            />
          )}
        </TabsContent>
      </Tabs>

      <Link
        to="/search"
        search={{ type: 'pessoas' }}
        className={buttonVariants({
          variant: 'outline',
          className: 'mt-6 h-11 w-full',
        })}
      >
        <Search aria-hidden="true" /> Encontrar pessoas
      </Link>
      <p className="mt-3 text-center text-[11px] text-muted-foreground">
        Demonstração: as mudanças não ficam salvas após recarregar.
      </p>

      <UnfriendDialog
        person={selected}
        open={selected !== null}
        onOpenChange={(open) => {
          if (!open) setSelected(null);
        }}
        onConfirm={(person) => {
          unfriend(person.id);
          setSelected(null);
          toast(`Amizade com ${person.name} desfeita neste exemplo`);
        }}
      />
    </div>
  );
}

function RequestCard({
  person,
  onAccept,
  onDecline,
}: {
  person: Person;
  onAccept: () => void;
  onDecline: () => void;
}) {
  return (
    <article className="rounded-xl border border-primary/35 bg-card p-4">
      <div className="flex items-center gap-3">
        <Avatar name={person.fullName} src={person.avatar} />
        <p className="min-w-0 flex-1 text-sm">
          <strong>{person.name}</strong> quer ser seu amigo
        </p>
      </div>
      <div className="mt-3 grid grid-cols-2 gap-2">
        <Button type="button" variant="outline" onClick={onDecline}>
          Recusar
        </Button>
        <Button type="button" onClick={onAccept}>
          Aceitar
        </Button>
      </div>
    </article>
  );
}

function FriendRow({
  friend,
  onUnfriend,
}: {
  friend: Person;
  onUnfriend: () => void;
}) {
  return (
    <li className="flex items-center gap-3 p-3 sm:p-4">
      <Avatar
        name={friend.fullName}
        src={friend.avatar}
        online={friend.online}
      />
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-semibold">{friend.name}</p>
        <p className="truncate text-xs text-muted-foreground">
          {friend.status}
        </p>
      </div>
      <Link
        to="/messages/$id"
        params={{ id: friend.id }}
        className={buttonVariants({
          variant: 'outline',
          size: 'sm',
          className: 'shrink-0 px-2 sm:px-3',
        })}
      >
        <MessageCircle className="sm:hidden" aria-hidden="true" />
        <span className="hidden sm:inline">Mensagem</span>
        <span className="sr-only sm:hidden">Mensagem para {friend.name}</span>
      </Link>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label={`Opções para ${friend.name}`}
            className="size-8 shrink-0 hover:bg-primary/15"
          >
            <MoreHorizontal aria-hidden="true" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-48">
          <DropdownMenuItem asChild className="cursor-pointer">
            <Link to="/u/$username" params={{ username: friend.id }}>
              <UserRound aria-hidden="true" /> Ver perfil
            </Link>
          </DropdownMenuItem>
          <DropdownMenuItem
            onSelect={onUnfriend}
            className="cursor-pointer text-destructive focus:bg-destructive/10 focus:text-destructive"
          >
            <UserRoundX aria-hidden="true" /> Desfazer amizade
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </li>
  );
}

function EmptyState({ title, text }: { title: string; text: string }) {
  return (
    <div className="rounded-xl border border-dashed border-border bg-card px-5 py-10 text-center">
      <UserRound
        className="mx-auto size-7 text-muted-foreground"
        aria-hidden="true"
      />
      <h2 className="mt-3 font-serif text-lg font-medium">{title}</h2>
      <p className="mx-auto mt-1 max-w-sm text-sm text-muted-foreground">
        {text}
      </p>
    </div>
  );
}
