import {
  Link,
  useNavigate,
  useRouter,
  useRouterState,
  useSearch,
} from '@tanstack/react-router';
import { useRef, useState, type ReactNode } from 'react';
import {
  ArrowLeft,
  X,
  Bell,
  Compass,
  Home,
  MessageCircle,
  Search,
  User,
  Users,
} from 'lucide-react';
import { BrandLogo } from '@/components/ui/brand-logo';
import { ThemeToggle } from '@/components/ui/theme-toggle';
import { updateSearchQuery } from '@/lib/search-query';
import { cn } from '@/lib/utils';
import { useNotifications } from '@/components/app/notifications-context';

/** Main destinations shared by every signed-in screen. */
const NAV = [
  { label: 'Home', href: '/home', icon: Home },
  { label: 'Discover', href: '/discover', icon: Compass },
  { label: 'Clubes', href: '/clubs', icon: Users },
  { label: 'Mensagens', href: '/messages', icon: MessageCircle },
  { label: 'Perfil', href: '/u/me', icon: User },
] as const;

function NavDestination({
  href,
  current,
  className,
  children,
}: {
  href: string;
  current: boolean;
  className: string;
  children: ReactNode;
}) {
  const props = {
    className,
    'aria-current': current ? ('page' as const) : undefined,
  };
  if (
    href === '/home' ||
    href === '/discover' ||
    href === '/clubs' ||
    href === '/messages'
  )
    return (
      <Link to={href} {...props}>
        {children}
      </Link>
    );
  if (href === '/u/me')
    return (
      <Link to="/u/$username" params={{ username: 'me' }} {...props}>
        {children}
      </Link>
    );
  return (
    <a href={href} {...props}>
      {children}
    </a>
  );
}

export function AppShell({
  active,
  children,
}: {
  active: string;
  children: ReactNode;
}) {
  const pathname = useRouterState({
    select: (state) => state.location.pathname,
  });
  const search = useSearch({ strict: false });
  const navigate = useNavigate();
  const router = useRouter();
  const { unread } = useNotifications();
  const isNotifications = pathname === '/notifications';
  const isSearch = pathname === '/search';
  const isMessages =
    pathname === '/messages' || pathname.startsWith('/messages/');
  const isMessageChat =
    isMessages && pathname !== '/messages' && pathname !== '/messages/';
  const isMyClubs = pathname === '/clubs';
  const isNewClub = pathname === '/clubs/new';
  const isMedia = pathname.startsWith('/media/');
  const cycleMatch = /^\/clubs\/([^/]+)\/cycles\//.exec(pathname);
  const isCycle = cycleMatch !== null;
  const isClub = pathname.startsWith('/clubs/') && !isCycle;
  const isFriends = pathname === '/friends';
  const isSettings = pathname === '/settings';
  const isProfile = pathname.startsWith('/u/');
  const isSocial = isFriends || isSettings || isProfile;
  const q = isSearch ? (search.q ?? '') : '';
  const input = useRef<HTMLInputElement>(null);
  // Keep keystrokes immediate while the router commits the URL asynchronously.
  const [draft, setDraft] = useState<string | null>(null);
  const revision = useRef(0);
  const updateQuery = (value: string) => {
    setDraft(value);
    const current = ++revision.current;
    void navigate({
      to: '/search',
      search: (prev) => updateSearchQuery(isSearch ? prev : {}, value),
      replace: isSearch,
      resetScroll: false,
    }).finally(() => {
      if (revision.current === current) setDraft(null);
    });
  };
  const iconBtn =
    'relative flex size-10 shrink-0 items-center justify-center rounded-full text-foreground transition-colors hover:bg-primary/15 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring';
  const bell = (
    <Link
      to="/notifications"
      aria-label={`Notificações, ${unread} não lidas`}
      className={iconBtn}
    >
      <Bell className="size-5" />
      {unread > 0 && (
        <span className="absolute right-1 top-1 flex min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[10px] font-semibold leading-4 text-primary-foreground">
          {unread}
        </span>
      )}
    </Link>
  );

  return (
    <div
      className={cn(
        'min-h-screen bg-background text-foreground md:grid md:grid-cols-[15rem_minmax(0,1fr)]',
        isMessages && 'h-dvh overflow-hidden',
      )}
    >
      <aside className="sticky top-0 hidden h-screen flex-col border-r border-border bg-card px-4 py-6 md:flex">
        <Link to="/home" className="px-2">
          <BrandLogo variant="compact" />
        </Link>
        <nav aria-label="Principal" className="mt-8 flex flex-1 flex-col gap-1">
          {NAV.map(({ label, href, icon: Icon }) => {
            const on = href === active;
            return (
              <NavDestination
                key={href}
                href={href}
                current={on}
                className={cn(
                  'flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition-colors hover:bg-primary/15',
                  on
                    ? 'bg-primary/15 font-semibold text-accent dark:text-primary'
                    : 'text-muted-foreground',
                )}
              >
                <Icon className="size-5" /> {label}
              </NavDestination>
            );
          })}
        </nav>
        <div className="flex flex-col gap-1 px-3 text-xs text-muted-foreground">
          <Link to="/rotas" className="hover:text-foreground hover:underline">
            Todas as rotas
          </Link>
          <Link to="/privacy" className="hover:text-foreground hover:underline">
            Política de Privacidade
          </Link>
          <Link to="/terms" className="hover:text-foreground hover:underline">
            Termos de Uso
          </Link>
        </div>
      </aside>

      <div
        className={cn(
          'flex min-w-0 flex-col pb-20 md:pb-0',
          isMessages && 'h-dvh min-h-0 pb-14 md:pb-0',
        )}
      >
        <header className="sticky top-0 z-20 flex items-center gap-2 border-b border-border bg-background/90 px-4 py-2 backdrop-blur md:px-8 md:py-3">
          <Link
            to="/home"
            className={cn(
              'md:hidden',
              (isSearch ||
                isMedia ||
                isClub ||
                isCycle ||
                isSocial ||
                isMyClubs ||
                isMessages ||
                isNotifications) &&
                'hidden',
            )}
          >
            <BrandLogo variant="compact" />
          </Link>
          {isNotifications && (
            <button
              type="button"
              onClick={() => {
                if (router.history.canGoBack()) router.history.back();
                else void navigate({ to: '/home' });
              }}
              className="inline-flex shrink-0 items-center gap-2 rounded-md px-2 py-2 text-sm font-semibold transition-colors hover:bg-primary/15 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
            >
              <ArrowLeft className="size-5" aria-hidden />
              Notificações
            </button>
          )}
          {isMessages &&
            (isMessageChat ? (
              <Link
                to="/messages"
                className="inline-flex items-center gap-1 rounded-md px-2 py-2 text-sm font-medium transition-colors hover:bg-primary/15 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring md:hidden"
              >
                <ArrowLeft className="size-5" /> Voltar
              </Link>
            ) : (
              <h1 className="text-base font-semibold md:hidden">Mensagens</h1>
            ))}
          {isMyClubs && (
            <h1 className="text-base font-semibold md:hidden">Clubes</h1>
          )}
          {isSearch && (
            <button
              type="button"
              aria-label="Voltar"
              className={cn(iconBtn, 'md:hidden')}
              onClick={() => {
                if (router.history.canGoBack()) router.history.back();
                else void navigate({ to: '/home' });
              }}
            >
              <ArrowLeft className="size-5" />
            </button>
          )}
          {isMedia && (
            <button
              type="button"
              className="inline-flex items-center gap-1 rounded-md px-2 py-2 text-sm font-medium transition-colors hover:bg-primary/15 hover:text-foreground focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring md:hidden"
              onClick={() => {
                const cameFromApp =
                  document.referrer &&
                  new URL(document.referrer).origin === window.location.origin;
                if (router.history.canGoBack() || cameFromApp)
                  router.history.back();
                else window.location.assign('/discover');
              }}
            >
              <ArrowLeft className="size-5" /> Mídia
            </button>
          )}
          {isClub && (
            <button
              type="button"
              className="inline-flex items-center gap-1 rounded-md px-2 py-2 text-sm font-medium transition-colors hover:bg-primary/15 hover:text-foreground focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring md:hidden"
              onClick={() => {
                if (isNewClub) {
                  if (router.history.canGoBack()) router.history.back();
                  else void navigate({ to: '/clubs' });
                  return;
                }
                const cameFromApp =
                  document.referrer &&
                  new URL(document.referrer).origin === window.location.origin;
                if (router.history.canGoBack() || cameFromApp)
                  router.history.back();
                else window.location.assign('/clubs');
              }}
            >
              <ArrowLeft className="size-5" />{' '}
              {isNewClub ? 'Novo clube' : 'Clube'}
            </button>
          )}
          {cycleMatch && (
            <Link
              to="/clubs/$id"
              params={{ id: cycleMatch[1]! }}
              className="inline-flex items-center gap-1 rounded-md px-2 py-2 text-sm font-medium transition-colors hover:bg-primary/15 hover:text-foreground focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring md:hidden"
            >
              <ArrowLeft className="size-5" /> Ciclo
            </Link>
          )}
          {isFriends && (
            <Link
              to="/u/$username"
              params={{ username: 'me' }}
              className="inline-flex items-center gap-1 rounded-md px-2 py-2 text-sm font-medium transition-colors hover:bg-primary/15 hover:text-foreground focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring md:hidden"
            >
              <ArrowLeft className="size-5" /> Amigos
            </Link>
          )}
          {isSettings && (
            <Link
              to="/u/$username"
              params={{ username: 'me' }}
              className="inline-flex items-center gap-1 rounded-md px-2 py-2 text-sm font-medium transition-colors hover:bg-primary/15 hover:text-foreground focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring md:hidden"
            >
              <ArrowLeft className="size-5" /> Configurações
            </Link>
          )}
          {isProfile && (
            <Link
              to={pathname === '/u/me' ? '/home' : '/friends'}
              className="inline-flex items-center gap-1 rounded-md px-2 py-2 text-sm font-medium transition-colors hover:bg-primary/15 hover:text-foreground focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring md:hidden"
            >
              <ArrowLeft className="size-5" /> Perfil
            </Link>
          )}
          <form
            role="search"
            onSubmit={(e) => e.preventDefault()}
            className={cn(
              'relative min-w-0 max-w-md flex-1',
              isNotifications
                ? 'hidden'
                : isSearch
                  ? 'block'
                  : 'hidden md:block',
            )}
          >
            <Search className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <input
              ref={input}
              type="search"
              aria-label="Buscar"
              value={draft ?? q}
              onChange={(e) => updateQuery(e.target.value)}
              placeholder="Buscar livros, filmes, clubes…"
              className="h-10 w-full rounded-full border border-input bg-card pl-10 pr-10 text-sm text-foreground placeholder:text-muted-foreground focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring [&::-webkit-search-cancel-button]:hidden"
            />
            {(draft ?? q) !== '' && (
              <button
                type="button"
                aria-label="Limpar busca"
                onClick={() => {
                  updateQuery('');
                  input.current?.focus();
                }}
                className="absolute right-1 top-1/2 flex size-8 -translate-y-1/2 items-center justify-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
              >
                <X className="size-4" />
              </button>
            )}
          </form>
          <div
            className={cn(
              'ml-auto flex items-center gap-1',
              isSearch && 'hidden md:flex',
            )}
          >
            <Link
              to="/search"
              search={isMyClubs ? { type: 'clubes' } : {}}
              aria-label="Buscar"
              className={cn(
                iconBtn,
                'md:hidden',
                (isMedia ||
                  isClub ||
                  isCycle ||
                  isSocial ||
                  isMessages ||
                  isNotifications) &&
                  'hidden',
              )}
            >
              <Search className="size-5" />
            </Link>
            <ThemeToggle variant="icon" />
            {bell}
          </div>
        </header>
        <main className={cn('flex-1', isMessages && 'min-h-0')}>
          {children}
        </main>
      </div>

      <nav
        aria-label="Navegação inferior"
        className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t border-border bg-card md:hidden"
      >
        {NAV.map(({ label, href, icon: Icon }) => {
          const on = href === active;
          return (
            <NavDestination
              key={href}
              href={href}
              current={on}
              className={cn(
                'flex flex-col items-center gap-1 py-2 text-[11px]',
                on
                  ? 'font-semibold text-accent dark:text-primary'
                  : 'text-muted-foreground',
              )}
            >
              <Icon className="size-5" /> {label}
            </NavDestination>
          );
        })}
      </nav>
    </div>
  );
}
