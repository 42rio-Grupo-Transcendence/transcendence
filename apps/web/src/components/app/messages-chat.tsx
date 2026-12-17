import { Link } from '@tanstack/react-router';
import { useEffect, useRef, useState } from 'react';
import { Check, Loader2, LockKeyhole, Send } from 'lucide-react';
import { Avatar } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  canSendMessage,
  getChatPerson,
  type ChatState,
} from '@/lib/messages-data';
import { cn } from '@/lib/utils';
import { useMessages } from './messages-context';
import { useSocial } from './social-context';

export function MessagesChat({
  id,
  desktopDefault = false,
}: {
  id: string;
  desktopDefault?: boolean;
}) {
  const { conversations, read, send } = useMessages();
  const { friends } = useSocial();
  const [text, setText] = useState('');
  const [simulation, setSimulation] = useState<ChatState>('connected');
  const end = useRef<HTMLDivElement>(null);
  const person = getChatPerson(id);
  const conversation = conversations.find((item) => item.id === id);
  const isFriend = friends.some((friend) => friend.id === id);
  const state = !isFriend ? 'unfriended' : simulation;
  const allowed = canSendMessage(state, isFriend, text);
  const unread = conversation?.unread ?? 0;
  useEffect(() => {
    const media = window.matchMedia('(min-width: 768px)');
    const mark = () => {
      if (unread > 0 && (!desktopDefault || media.matches)) read(id);
    };
    mark();
    media.addEventListener('change', mark);
    return () => media.removeEventListener('change', mark);
  }, [id, desktopDefault, unread, read]);
  useEffect(() => {
    end.current?.scrollIntoView({ block: 'nearest' });
  }, [conversation?.messages.length, id]);
  if (!person) return null;
  return (
    <section
      aria-label={`Conversa com ${person.name}`}
      className="flex h-full min-h-0 flex-col bg-background"
    >
      <header className="flex shrink-0 items-center gap-3 border-b border-border bg-card px-4 py-4 md:px-7 md:py-5">
        <Avatar
          name={person.name}
          src={person.avatar}
          online={person.online && state !== 'unfriended'}
        />
        <div className="min-w-0 flex-1">
          <h2 className="font-serif text-xl font-semibold">{person.name}</h2>
          <p className="mt-0.5 flex items-center gap-1.5 text-xs text-muted-foreground">
            {person.online && state !== 'unfriended' && (
              <span className="size-1.5 rounded-full bg-success" />
            )}
            {state === 'unfriended'
              ? 'Amizade desfeita'
              : person.online
                ? 'Online agora'
                : 'Offline'}
          </p>
        </div>
        <Link
          to="/u/$username"
          params={{ username: person.id }}
          className="shrink-0 rounded-md px-2 py-2 text-xs text-muted-foreground transition-colors hover:bg-primary/15 hover:text-foreground focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
        >
          Ver perfil
        </Link>
      </header>
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-border px-4 py-2 md:px-7">
        <span className="text-[10px] text-muted-foreground">
          Simular estado · exemplo
        </span>
        <Select
          value={simulation}
          onValueChange={(value) => {
            if (
              value === 'connected' ||
              value === 'reconnecting' ||
              value === 'unfriended'
            )
              setSimulation(value);
          }}
        >
          <SelectTrigger
            aria-label="Simular estado da conversa"
            className="h-8 w-48 bg-card text-xs"
          >
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="connected">Normal (Conectado)</SelectItem>
            <SelectItem value="reconnecting">Reconectando...</SelectItem>
            <SelectItem value="unfriended">Amizade desfeita</SelectItem>
          </SelectContent>
        </Select>
      </div>
      {state !== 'connected' && (
        <div
          role="status"
          className="flex shrink-0 items-start gap-2 border-b border-primary/25 bg-primary/10 px-4 py-3 text-xs leading-relaxed md:px-7"
        >
          {state === 'reconnecting' ? (
            <Loader2
              className="size-4 shrink-0 animate-spin"
              aria-hidden="true"
            />
          ) : (
            <LockKeyhole className="size-4 shrink-0" aria-hidden="true" />
          )}
          <span>
            {state === 'reconnecting'
              ? 'Reconectando...'
              : 'Vocês não são mais amigos. O histórico fica apenas para leitura.'}
          </span>
        </div>
      )}
      <div
        role="log"
        aria-label={`Mensagens com ${person.name}`}
        aria-live="polite"
        className="min-h-0 flex-1 overflow-y-auto px-4 py-5 md:px-7 md:py-7"
      >
        <p className="mb-6 text-center text-[10px] uppercase tracking-widest text-muted-foreground">
          Conversa demonstrativa
        </p>
        <div className="space-y-4">
          {conversation?.messages.map((message) => (
            <div
              key={message.id}
              className={cn(
                'flex',
                message.direction === 'outgoing'
                  ? 'justify-end'
                  : 'justify-start',
              )}
            >
              <div
                className={cn(
                  'max-w-[85%] rounded-2xl px-4 py-3 sm:max-w-[75%]',
                  message.direction === 'outgoing'
                    ? 'rounded-br-sm bg-primary text-primary-foreground'
                    : 'rounded-bl-sm border border-border bg-card text-card-foreground',
                )}
              >
                <p className="whitespace-pre-wrap break-words text-sm leading-relaxed [overflow-wrap:anywhere]">
                  {message.text}
                </p>
                <p className="mt-2 flex items-center justify-end gap-1 text-[10px] opacity-75">
                  <span>{message.time}</span>
                  {message.direction === 'outgoing' && (
                    <>
                      <Check className="size-3" aria-hidden="true" />
                      <span>Enviada</span>
                    </>
                  )}
                </p>
              </div>
            </div>
          ))}
        </div>
        {!conversation?.messages.length && (
          <p className="text-center text-sm text-muted-foreground">
            Diga oi para {person.name} e compartilhe uma boa história.
          </p>
        )}
        <div ref={end} />
      </div>
      <form
        className="flex shrink-0 items-center gap-2 border-t border-border bg-card px-4 py-3 md:px-7 md:py-4"
        onSubmit={(event) => {
          event.preventDefault();
          if (!allowed) return;
          send(id, text, state);
          setText('');
        }}
      >
        <Input
          aria-label="Escreva uma mensagem"
          placeholder="Escreva uma mensagem..."
          value={text}
          onChange={(event) => setText(event.target.value)}
          disabled={state !== 'connected'}
          autoComplete="off"
        />
        <Button
          type="submit"
          size="icon"
          className="size-10 shrink-0"
          aria-label="Enviar mensagem"
          disabled={!allowed}
        >
          <Send aria-hidden="true" />
        </Button>
      </form>
    </section>
  );
}
