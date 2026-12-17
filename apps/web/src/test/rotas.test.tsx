import { QueryClient } from '@tanstack/react-query';
import {
  RouterProvider,
  createMemoryHistory,
  createRouter,
} from '@tanstack/react-router';
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import { routeTree } from '@/routeTree.gen';

afterEach(cleanup);

// Every route the app registers must stay reachable from the index page,
// otherwise a new screen is invisible to someone opening the published project.
const ROUTE_PATHS = [
  '/',
  '/design-system',
  '/discover',
  '/friends',
  '/messages',
  '/notifications',
  '/clubs',
  '/clubs/new',
  '/home',
  '/login',
  '/forgot-password',
  '/reset-password',
  '/onboarding',
  '/privacy',
  '/register',
  '/search',
  '/settings',
  '/settings/delete-account',
  '/settings/profile',
  '/terms',
];

async function renderIndex() {
  const router = createRouter({
    routeTree,
    context: { queryClient: new QueryClient() },
    history: createMemoryHistory({ initialEntries: ['/rotas'] }),
  });
  await router.load();
  render(<RouterProvider router={router} />);
  return router;
}

describe('Índice de rotas', () => {
  it('links every registered route path', async () => {
    await renderIndex();

    const hrefs = screen
      .getAllByRole('link')
      .map((link) => link.getAttribute('href'));

    for (const path of ROUTE_PATHS) {
      expect(hrefs, `${path} should be linked from the index`).toContain(path);
    }
  });

  it('links the dynamic media and club screens with real demo ids', async () => {
    await renderIndex();

    const hrefs = screen
      .getAllByRole('link')
      .map((link) => link.getAttribute('href'));

    expect(hrefs).toContain('/media/duna');
    expect(hrefs).toContain('/clubs/sci-fi-after-dark?view=visitor');
    expect(hrefs).toContain('/clubs/classicos-em-30-dias');
    expect(hrefs).toContain('/clubs/ghibli-por-convite');
    expect(hrefs).toContain('/clubs/sci-fi-after-dark/cycles/duna');
    expect(hrefs).toContain('/clubs/new?mediaId=duna');
    expect(hrefs).toContain('/clubs/leitores-de-duna/cycles/new?mediaId=duna');
    expect(hrefs).toContain('/clubs/leitores-de-duna?view=moderator');
    expect(hrefs).toContain('/clubs/leitores-de-duna/settings');
    expect(hrefs).toContain('/u/me');
    expect(hrefs).toContain('/u/ana');
    expect(hrefs).toContain('/messages/ana');
    expect(hrefs).toContain('/reset-password/demo-token');
  });
});
