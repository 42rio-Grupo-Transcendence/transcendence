import {
  Link,
  Outlet,
  useNavigate,
  useRouterState,
  useSearch,
} from '@tanstack/react-router';
import { useRef, useState } from 'react';
import { MessageCircle, Plus, Search } from 'lucide-react';
import { Avatar } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Modal } from '@/components/ui/modal';
import { cn } from '@/lib/utils';
import {
  conversationPreview,
  filterConversations,
  getChatPerson,
} from '@/lib/messages-data';
import { useMessages } from './messages-context';
import { useSocial } from './social-context';

export function MessagesWorkspace() {
  const pathname = useRouterState({
    select: (state) => state.location.pathname,
  });
  const isList = pathname === '/messages' || pathname === '/messages/';
  const selectedId = isList ? 'ana' : pathname.split('/').at(-1);
  const search = useSearch({ from: '/messages' });
  const navigate = useNavigate({ from: '/messages' });
  const { conversations, open, read } = useMessages();
  const { friends } = useSocial();
  const [newMessage, setNewMessage] = useState(false);
  const [draft, setDraft] = useState<string | null>(null);
  const revision = useRef(0);
  const filtered = filterConversations(
    conversations,
    search.conversation ?? '',
  );
  return (
    <div className="grid h-full min-h-0 md:grid-cols-[20rem_minmax(0,1fr)] lg:grid-cols-[22rem_minmax(0,1fr)]">
      <section
        aria-label="Lista de conversas"
        className={cn(
          'flex min-h-0 flex-col border-border bg-card md:border-r',
          !isList && 'hidden md:flex',
        )}
      >
        <div className="space-y-4 px-4 pb-4 pt-5 md:px-5 md:pt-6">
          <h1 className="hidden font-serif text-2xl font-semibold md:block">
            Mensagens
          </h1>
          <Input
            type="search"
            aria-label="Buscar conversa"
            placeholder="Buscar conversa"
            icon={<Search />}
            value={draft ?? search.conversation ?? ''}
            onChange={(event) => {
              const value = event.target.value;
              setDraft(value);
              const current = ++revision.current;
              void navigate({
                to: '.',
                search: () => (value ? { conversation: value } : {}),
                replace: true,
                resetScroll: false,
              }).finally(() => {
                if (revision.current === current) setDraft(null);
              });
            }}
          />
          <Button
            type="button"
            variant="outline"
            className="w-full hover:bg-primary/15 hover:text-foreground"
            onClick={() => setNewMessage(true)}
          >
            <Plus aria-hidden="true" /> Nova mensagem
          </Button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto px-3">
          {filtered.length > 0 ? (
            <ul className="space-y-1">
              {filtered.map((conversation) => {
                const person = getChatPerson(conversation.id);
                if (!person) return null;
                const selected = selectedId === conversation.id;
                return (
                  <li key={conversation.id}>
                    <Link
                      to="/messages/$id"
                      params={{ id: conversation.id }}
                      search={search}
                      onClick={() => {
                        open(conversation.id);
                        read(conversation.id);
                      }}
                      aria-current={selected ? 'page' : undefined}
                      className={cn(
                        'flex items-center gap-3 rounded-xl border border-transparent px-3 py-4 transition-colors hover:bg-primary/10 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring',
                        selected &&
                          (isList
                            ? 'md:border-primary/25 md:bg-primary/10'
                            : 'border-primary/25 bg-primary/10'),
                      )}
                    >
                      <Avatar
                        name={person.name}
                        src={person.avatar}
                        online={person.online}
                      />
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-semibold">{person.name}</p>
                        <p className="mt-1 truncate text-xs text-muted-foreground">
                          {conversationPreview(conversation)}
                        </p>
                      </div>
                      <div className="flex shrink-0 flex-col items-end gap-2">
                        <span className="text-[10px] text-muted-foreground">
                          {conversation.time}
                        </span>
                        {conversation.unread > 0 && (
                          <span
                            aria-label={`${conversation.unread} mensagens não lidas de ${person.name}`}
                            className="flex size-5 items-center justify-center rounded-full bg-primary text-[10px] font-semibold text-primary-foreground"
                          >
                            {conversation.unread}
                          </span>
                        )}
                      </div>
                    </Link>
                  </li>
                );
              })}
            </ul>
          ) : (
            <div
              role="status"
              className="mx-1 rounded-xl border border-dashed border-border p-5 text-center"
            >
              <MessageCircle
                className="mx-auto size-6 text-muted-foreground"
                aria-hidden="true"
              />
              <p className="mt-3 text-sm text-muted-foreground">
                Sem conversas ainda. Comece uma pela lista de amigos.
              </p>
              {search.conversation && (
                <Button
                  variant="link"
                  className="mt-2 text-foreground"
                  onClick={() => {
                    void navigate({ to: '.', search: {}, replace: true });
                  }}
                >
                  Limpar busca
                </Button>
              )}
            </div>
          )}
        </div>
        <p className="px-5 py-4 text-[10px] leading-relaxed text-muted-foreground">
          Demonstração: mensagens e leituras ficam apenas nesta sessão, sem
          envio real.
        </p>
      </section>
      <div className={cn('min-h-0 min-w-0', isList && 'hidden md:block')}>
        <Outlet />
      </div>
      <Modal
        open={newMessage}
        onOpenChange={setNewMessage}
        title="Nova mensagem"
        description="Escolha um amigo para abrir uma conversa demonstrativa."
      >
        <div className="space-y-2">
          {friends.length ? (
            friends.map((friend) => (
              <button
                type="button"
                key={friend.id}
                aria-label={`Abrir conversa com ${friend.name}`}
                className="flex w-full items-center gap-3 rounded-lg p-3 text-left transition-colors hover:bg-primary/15 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
                onClick={() => {
                  open(friend.id);
                  read(friend.id);
                  setNewMessage(false);
                  void navigate({
                    to: '/messages/$id',
                    params: { id: friend.id },
                    search: {},
                  });
                }}
              >
                <Avatar
                  name={friend.name}
                  src={friend.avatar}
                  online={getChatPerson(friend.id)?.online ?? false}
                />
                <span className="flex-1 text-sm font-medium">
                  {friend.name}
                </span>
                <MessageCircle
                  className="size-4 text-muted-foreground"
                  aria-hidden="true"
                />
              </button>
            ))
          ) : (
            <p className="text-sm text-muted-foreground">
              Nenhum amigo disponível. Encontre pessoas na página Amigos.
            </p>
          )}
        </div>
      </Modal>
    </div>
  );
}
