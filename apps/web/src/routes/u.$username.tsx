import { createFileRoute, Link, notFound } from '@tanstack/react-router';
import {
  ArrowLeft,
  BookOpen,
  Check,
  MessageCircle,
  Pencil,
  Star,
  Users,
} from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import {
  useProgress,
  DUNA_PROGRESS_KEY,
} from '@/components/app/progress-context';
import { useSocial } from '@/components/app/social-context';
import { UnfriendDialog } from '@/components/app/unfriend-dialog';
import { Avatar } from '@/components/ui/avatar';
import { Button, buttonVariants } from '@/components/ui/button';
import { PROFILE_DIRECTORY, type Person } from '@/lib/social-data';

const OWN_PROFILE: Person = {
  id: 'me',
  name: 'Ana',
  fullName: 'Ana Souza',
  handle: '@ana',
  status: 'online',
  avatar: '/images/ana.jpg',
  online: true,
};

function profileFor(username: string): Person | undefined {
  if (username === 'me') return OWN_PROFILE;
  return PROFILE_DIRECTORY.find((person) => person.id === username);
}

export const Route = createFileRoute('/u/$username')({
  loader: ({ params }) => {
    if (!profileFor(params.username)) throw notFound();
  },
  head: ({ params }) => {
    const person = profileFor(params.username);
    const title = person
      ? `${person.fullName} · CommonRoom`
      : 'Perfil indisponível · CommonRoom';
    const description = person
      ? `${person.fullName} no CommonRoom: progresso, histórias concluídas e clubes em comum.`
      : 'Este perfil não existe no catálogo demonstrativo.';
    return {
      meta: [
        { title },
        { name: 'description', content: description },
        { property: 'og:title', content: title },
        { property: 'og:description', content: description },
        { property: 'og:type', content: 'profile' },
        { name: 'twitter:card', content: 'summary' },
      ],
    };
  },
  component: ProfilePage,
});

function ProfilePage() {
  const { username } = Route.useParams();
  const { friends, unfriend } = useSocial();
  const own = username === 'me';
  const { values, history } = useProgress();
  const person = profileFor(username)!;
  const isFriend = !own && friends.some((friend) => friend.id === person.id);
  const [unfriendOpen, setUnfriendOpen] = useState(false);

  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-5 md:px-8 md:py-8">
      <Link
        to={own ? '/home' : '/friends'}
        className="mb-5 hidden w-fit items-center gap-1 rounded-md px-2 py-1 text-sm text-muted-foreground transition-colors hover:bg-primary/15 hover:text-foreground focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring md:inline-flex"
      >
        <ArrowLeft className="size-4" aria-hidden="true" />{' '}
        {own ? 'Home' : 'Amigos'}
      </Link>

      <section
        aria-labelledby="profile-name"
        className="flex items-start gap-4"
      >
        <Avatar
          name={person.fullName}
          src={person.avatar}
          online={person.online}
          className="size-20 text-xl"
        />
        <div className="min-w-0 flex-1 pt-1">
          <h1
            id="profile-name"
            className="break-words font-serif text-2xl font-semibold sm:text-3xl"
          >
            {person.fullName}
          </h1>
          <p className="mt-1 text-xs text-muted-foreground sm:text-sm">
            {person.handle} · {person.online ? 'online' : person.status}
          </p>
          <p className="mt-2 text-xs leading-5 text-muted-foreground sm:text-sm">
            Ficção científica, anime e clássicos
          </p>
        </div>
      </section>

      <div className="mt-5 grid grid-cols-2 gap-2">
        {own ? (
          <>
            <Link
              to="/settings/profile"
              className={buttonVariants({ variant: 'outline' })}
            >
              <Pencil aria-hidden="true" /> Editar perfil
            </Link>
            <Link to="/friends" className={buttonVariants()}>
              <Users aria-hidden="true" /> Amigos ({friends.length})
            </Link>
          </>
        ) : (
          <>
            <Button
              type="button"
              variant={isFriend ? 'outline' : 'secondary'}
              disabled={!isFriend}
              onClick={() => setUnfriendOpen(true)}
            >
              {isFriend ? (
                <>
                  <Check aria-hidden="true" /> Amigos
                </>
              ) : (
                'Amizade desfeita'
              )}
            </Button>
            <Link
              to="/messages/$id"
              params={{ id: person.id }}
              aria-disabled={!isFriend}
              onClick={(event) => {
                if (!isFriend) event.preventDefault();
              }}
              className={buttonVariants({
                variant: 'secondary',
                className: !isFriend
                  ? 'pointer-events-none opacity-50'
                  : undefined,
              })}
            >
              <MessageCircle aria-hidden="true" /> Mensagem
            </Link>
          </>
        )}
      </div>

      {(!own || !history['duna']) && (
        <section aria-labelledby="reading-title" className="mt-8">
          <h2 id="reading-title" className="font-serif text-lg font-semibold">
            Em andamento
          </h2>
          <Link
            to="/media/$id"
            params={{ id: 'duna' }}
            className="mt-3 flex items-center gap-4 rounded-xl border border-border bg-card p-4 transition-colors hover:border-primary hover:bg-primary/5 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
          >
            <img
              src="/images/duna.jpg"
              alt="Capa de Duna"
              className="aspect-[2/3] w-14 rounded-md border border-border object-cover"
            />
            <div className="min-w-0 flex-1">
              <p className="font-semibold">Duna</p>
              <p className="mt-1 text-xs text-muted-foreground sm:text-sm">
                Sci-Fi After Dark · Cap.{' '}
                {own ? (values[DUNA_PROGRESS_KEY] ?? 8) : 12}
              </p>
            </div>
            <BookOpen className="size-5 text-primary" aria-hidden="true" />
          </Link>
        </section>
      )}

      <section aria-labelledby="finished-title" className="mt-7">
        <h2 id="finished-title" className="font-serif text-lg font-semibold">
          Concluídos
        </h2>
        {own && history['duna'] && (
          <Link
            to="/media/$id"
            params={{ id: 'duna' }}
            className="mt-3 flex items-center gap-4 rounded-xl border border-border bg-card p-4 transition-colors hover:border-primary hover:bg-primary/5"
          >
            <img
              src="/images/duna.jpg"
              alt="Capa de Duna"
              width={56}
              height={84}
              className="aspect-[2/3] w-14 rounded-md border border-border object-cover"
            />
            <div>
              <p className="font-semibold">Duna</p>
              <p className="mt-1 text-xs text-muted-foreground">
                Concluído · exemplo desta sessão
              </p>
            </div>
            <Check className="ml-auto size-5 text-primary" aria-hidden="true" />
          </Link>
        )}
        <Link
          to="/media/$id"
          params={{ id: 'neuromancer' }}
          className="mt-3 flex items-center gap-4 rounded-xl border border-border bg-card p-4 transition-colors hover:border-primary hover:bg-primary/5 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
        >
          <img
            src="/images/neuromancer.jpg"
            alt="Capa de Neuromancer"
            className="aspect-[2/3] w-14 rounded-md border border-border object-cover"
          />
          <div className="min-w-0 flex-1">
            <p className="font-semibold">Neuromancer</p>
            <p className="mt-1 flex items-center gap-1 text-xs text-muted-foreground sm:text-sm">
              Review: 4 de 5{' '}
              <Star
                className="size-3.5 fill-primary text-primary"
                aria-hidden="true"
              />
            </p>
          </div>
        </Link>
      </section>

      <section aria-labelledby="clubs-title" className="mt-7">
        <h2 id="clubs-title" className="font-serif text-lg font-semibold">
          Clubes em comum
        </h2>
        <Link
          to="/clubs/$id"
          params={{ id: 'sci-fi-after-dark' }}
          className="mt-3 flex items-center gap-3 rounded-xl border border-border bg-card p-4 text-sm font-medium transition-colors hover:border-primary hover:bg-primary/5 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
        >
          <img
            src="/images/club-sci-fi.jpg"
            alt=""
            className="size-10 rounded-full border border-border object-cover"
          />{' '}
          Sci-Fi After Dark
        </Link>
      </section>
      <p className="mt-6 text-center text-[11px] text-muted-foreground">
        Perfil demonstrativo · nenhuma ação é salva permanentemente.
      </p>

      {!own && (
        <UnfriendDialog
          person={person}
          open={unfriendOpen}
          onOpenChange={setUnfriendOpen}
          onConfirm={(removed) => {
            unfriend(removed.id);
            setUnfriendOpen(false);
            toast(`Amizade com ${removed.name} desfeita neste exemplo`);
          }}
        />
      )}
    </div>
  );
}
