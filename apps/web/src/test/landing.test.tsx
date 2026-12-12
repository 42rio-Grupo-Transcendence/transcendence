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

async function renderLanding() {
  const router = createRouter({
    routeTree,
    context: { queryClient: new QueryClient() },
    history: createMemoryHistory({ initialEntries: ['/'] }),
  });
  await router.load();
  render(<RouterProvider router={router} />);
  return router;
}

describe('Landing publique ACS-01', () => {
  it('keeps the landing public without redirecting or rendering member navigation', async () => {
    const router = await renderLanding();
    expect(router.state.location.pathname).toBe('/');
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(
      'Leia e assista junto, no seu ritmo, sem spoilers.',
    );
    expect(
      screen.queryByRole('link', { name: /^Home$/ }),
    ).not.toBeInTheDocument();
    expect(
      screen.getAllByRole('link', { name: /^Criar conta grátis$/ }),
    ).toHaveLength(1);
    for (const link of screen.getAllByRole('link', {
      name: /^Criar conta grátis$/,
    })) {
      expect(link).toHaveAttribute('href', '/register');
    }
  });

  it('no longer shows the active clubs preview', async () => {
    await renderLanding();
    expect(
      screen.queryByRole('heading', { name: 'Clubes ativos agora' }),
    ).not.toBeInTheDocument();
  });
});
