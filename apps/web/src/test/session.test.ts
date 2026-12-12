import { QueryClient } from '@tanstack/react-query';
import { createMemoryHistory, createRouter } from '@tanstack/react-router';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { routeTree } from '@/routeTree.gen';
import { isMemberPath, safeRedirect } from '@/lib/session';

describe('session helpers', () => {
  it('marks member pages as protected and public pages as open', () => {
    expect(isMemberPath('/home')).toBe(true);
    expect(isMemberPath('/clubs/abc')).toBe(true);
    expect(isMemberPath('/settings/profile')).toBe(true);
    expect(isMemberPath('/')).toBe(false);
    expect(isMemberPath('/login')).toBe(false);
    expect(isMemberPath('/privacy')).toBe(false);
  });

  it('only accepts same-app redirects after login', () => {
    expect(safeRedirect('/clubs?x=1')).toBe('/clubs?x=1');
    expect(safeRedirect('//evil.example')).toBe('/home');
    expect(safeRedirect('https://evil.example')).toBe('/home');
    expect(safeRedirect(undefined)).toBe('/home');
  });
});

describe('member route guard', () => {
  const originalFetch = globalThis.fetch;
  afterEach(() => {
    globalThis.fetch = originalFetch;
  });

  it('sends visitors without a session to /login', async () => {
    globalThis.fetch = vi.fn(
      async () => new Response(null, { status: 401 }),
    ) as typeof fetch;
    const router = createRouter({
      routeTree,
      context: { queryClient: new QueryClient() },
      history: createMemoryHistory({ initialEntries: ['/home'] }),
    });

    await router.load();

    expect(router.state.location.pathname).toBe('/login');
    expect(router.state.location.search).toEqual({ redirect: '/home' });
  });
});
