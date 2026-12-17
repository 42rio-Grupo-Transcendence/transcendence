import { QueryClient } from '@tanstack/react-query';
import {
  RouterProvider,
  createMemoryHistory,
  createRouter,
} from '@tanstack/react-router';
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { routeTree } from '@/routeTree.gen';

afterEach(cleanup);

async function renderAt(entries: string[]) {
  const router = createRouter({
    routeTree,
    context: { queryClient: new QueryClient() },
    history: createMemoryHistory({
      initialEntries: entries,
      initialIndex: entries.length - 1,
    }),
  });
  await router.load();
  render(<RouterProvider router={router} />);
  return router;
}

describe.each(['/privacy', '/terms'])('Voltar em %s', (path) => {
  it('returns to the previous page even after jumping between sections', async () => {
    const router = await renderAt(['/', path]);
    const toc = screen.getByRole('navigation', { name: 'Nesta página' });
    const [first, second] = toc.querySelectorAll('a');

    await act(async () => {
      fireEvent.click(first!);
    });
    await act(async () => {
      fireEvent.click(second!);
    });
    await waitFor(() => expect(router.state.location.hash).toBe('secao-2'));

    fireEvent.click(screen.getByRole('button', { name: /Voltar/ }));
    await waitFor(() => expect(router.state.location.pathname).toBe('/'));
  });

  it('goes to the landing when the page was opened directly', async () => {
    const router = await renderAt([path]);
    fireEvent.click(screen.getByRole('button', { name: /Voltar/ }));
    await waitFor(() => expect(router.state.location.pathname).toBe('/'));
  });
});
