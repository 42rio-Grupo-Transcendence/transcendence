import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouter,
  useRouterState,
  HeadContent,
  redirect,
  type ErrorComponentProps,
} from '@tanstack/react-router';

import { AppShell } from '@/components/app/app-shell';
import { SocialProvider } from '@/components/app/social-context';
import { MessagesProvider } from '@/components/app/messages-context';
import { MyClubsProvider } from '@/components/app/my-clubs-context';
import { NotificationsProvider } from '@/components/app/notifications-context';
import { ProgressProvider } from '@/components/app/progress-context';
import { Toaster } from '@/components/ui/sonner';
import { getSession, isMemberPath } from '@/lib/session';

function NotFoundComponent() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-7xl font-bold text-foreground">404</h1>
        <h2 className="mt-4 text-xl font-semibold text-foreground">
          Page not found
        </h2>
        <p className="mt-2 text-sm text-muted-foreground">
          The page you're looking for doesn't exist or has been moved.
        </p>
        <div className="mt-6">
          <Link
            to="/"
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Go home
          </Link>
        </div>
      </div>
    </div>
  );
}

function ErrorComponent({ error, reset }: ErrorComponentProps) {
  console.error(error);
  const router = useRouter();

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-xl font-semibold tracking-tight text-foreground">
          This page didn't load
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Something went wrong on our end. You can try refreshing or head back
          home.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <button
            onClick={() => {
              router.invalidate();
              reset();
            }}
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Try again
          </button>
          <a
            href="/"
            className="inline-flex items-center justify-center rounded-md border border-input bg-background px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-accent"
          >
            Go home
          </a>
        </div>
      </div>
    </div>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()(
  {
    beforeLoad: async ({ context, location }) => {
      if (!isMemberPath(location.pathname)) return;
      const user = await getSession(context.queryClient);
      if (!user) {
        throw redirect({ to: '/login', search: { redirect: location.href } });
      }
    },
    head: () => ({
      meta: [
        { title: 'CommonRoom' },
        {
          name: 'description',
          content: 'Um lugar para compartilhar boas histórias.',
        },
        { name: 'author', content: 'CommonRoom' },
        { property: 'og:title', content: 'CommonRoom' },
        {
          property: 'og:description',
          content: 'Um lugar para compartilhar boas histórias.',
        },
        { property: 'og:type', content: 'website' },
        { name: 'twitter:card', content: 'summary_large_image' },
      ],
    }),
    component: RootComponent,
    notFoundComponent: NotFoundComponent,
    errorComponent: ErrorComponent,
  },
);

function RootComponent() {
  const { queryClient } = Route.useRouteContext();
  const pathname = useRouterState({
    select: (state) => state.location.pathname,
  });
  const appPage =
    pathname === '/home' ||
    pathname === '/search' ||
    pathname === '/friends' ||
    pathname === '/settings' ||
    pathname === '/clubs' ||
    pathname === '/messages' ||
    pathname === '/notifications' ||
    pathname.startsWith('/messages/') ||
    pathname.startsWith('/media/') ||
    pathname.startsWith('/clubs/') ||
    pathname.startsWith('/u/');
  const active =
    pathname === '/home'
      ? '/home'
      : pathname === '/messages' || pathname.startsWith('/messages/')
        ? '/messages'
        : pathname === '/clubs' || pathname.startsWith('/clubs/')
          ? '/clubs'
          : pathname === '/friends' ||
              pathname === '/settings' ||
              pathname.startsWith('/u/')
            ? '/u/me'
            : pathname === '/notifications'
              ? ''
              : '/discover';

  return (
    <QueryClientProvider client={queryClient}>
      <HeadContent />
      <SocialProvider>
        <MessagesProvider>
          <MyClubsProvider>
            <NotificationsProvider>
              <ProgressProvider>
                {/* Required: nested routes render here. Removing <Outlet /> breaks all child routes. */}
                {appPage ? (
                  <AppShell active={active}>
                    <Outlet />
                  </AppShell>
                ) : (
                  <Outlet />
                )}
                <Toaster position="top-center" />
              </ProgressProvider>
            </NotificationsProvider>
          </MyClubsProvider>
        </MessagesProvider>
      </SocialProvider>
    </QueryClientProvider>
  );
}
