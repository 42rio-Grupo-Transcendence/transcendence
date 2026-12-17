import { QueryClient } from '@tanstack/react-query';
import { createRouter, rootRouteId } from '@tanstack/react-router';
import { describe, expect, it } from 'vitest';

import { routeTree } from '@/routeTree.gen';

// Match routes without running loaders or rendering: loaders may need a server or
// network the test run lacks, and jsdom never loads the stylesheets React waits on.
describe('App routing', () => {
  it('matches a page for / instead of falling back to not found', () => {
    const router = createRouter({
      routeTree,
      context: { queryClient: new QueryClient() },
    });

    const matches = router.matchRoutes('/');

    expect(matches.at(-1)?.routeId).not.toBe(rootRouteId);
  });

  it('registers media details and the Discover fallback', () => {
    const router = createRouter({
      routeTree,
      context: { queryClient: new QueryClient() },
    });

    expect(router.matchRoutes('/media/duna').at(-1)?.routeId).toBe(
      '/media/$id',
    );
    expect(router.matchRoutes('/discover').at(-1)?.routeId).toBe('/discover');
  });

  it('registers the profile, profile editing and friends screens', () => {
    const router = createRouter({
      routeTree,
      context: { queryClient: new QueryClient() },
    });

    expect(router.matchRoutes('/u/me').at(-1)?.routeId).toBe('/u/$username');
    expect(router.matchRoutes('/settings/profile').at(-1)?.routeId).toBe(
      '/settings/profile',
    );
    expect(router.matchRoutes('/friends').at(-1)?.routeId).toBe('/friends');
  });

  it('registers club settings outside the club detail route', () => {
    const router = createRouter({
      routeTree,
      context: { queryClient: new QueryClient() },
    });

    expect(
      router.matchRoutes('/clubs/leitores-de-duna/settings').at(-1)?.routeId,
    ).toBe('/clubs/$id_/settings');
  });

  it('keeps settings, profile editing and account deletion as independent screens', () => {
    const router = createRouter({
      routeTree,
      context: { queryClient: new QueryClient() },
    });

    expect(router.matchRoutes('/settings').at(-1)?.routeId).toBe('/settings_');
    expect(router.matchRoutes('/settings/profile').at(-1)?.routeId).toBe(
      '/settings/profile',
    );
    expect(router.matchRoutes('/settings/delete-account').at(-1)?.routeId).toBe(
      '/settings/delete-account',
    );
  });
});
