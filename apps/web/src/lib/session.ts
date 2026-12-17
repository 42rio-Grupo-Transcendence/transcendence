import { queryOptions, type QueryClient } from '@tanstack/react-query';
import { ApiError, authApi, type AuthUser } from './api';

export const SESSION_QUERY_KEY = ['session'] as const;

/**
 * Current signed-in user, or null when there is no valid session.
 * The API keeps the session in httpOnly cookies; this only mirrors /auth/me.
 */
export const sessionQueryOptions = queryOptions({
  queryKey: SESSION_QUERY_KEY,
  queryFn: async (): Promise<AuthUser | null> => {
    try {
      return await authApi.me();
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) return null;
      throw error;
    }
  },
  retry: false,
  staleTime: 5 * 60 * 1000,
});

export function getSession(queryClient: QueryClient) {
  return queryClient.ensureQueryData(sessionQueryOptions);
}

export function setSession(queryClient: QueryClient, user: AuthUser | null) {
  queryClient.setQueryData(SESSION_QUERY_KEY, user);
}

/** Pages rendered inside AppShell require a signed-in user. */
export function isMemberPath(pathname: string) {
  return (
    pathname === '/home' ||
    pathname === '/search' ||
    pathname === '/discover' ||
    pathname === '/friends' ||
    pathname === '/settings' ||
    pathname === '/clubs' ||
    pathname === '/messages' ||
    pathname === '/notifications' ||
    pathname === '/onboarding' ||
    pathname.startsWith('/messages/') ||
    pathname.startsWith('/media/') ||
    pathname.startsWith('/clubs/') ||
    pathname.startsWith('/settings/') ||
    pathname.startsWith('/u/')
  );
}

/** Only same-app relative paths are accepted as post-login destinations. */
export function safeRedirect(value: unknown) {
  return typeof value === 'string' &&
    value.startsWith('/') &&
    !value.startsWith('//')
    ? value
    : '/home';
}
