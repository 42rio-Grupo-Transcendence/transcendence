import { createFileRoute, redirect } from '@tanstack/react-router';

/** Discover currently lives in the unified search/exploration screen. */
export const Route = createFileRoute('/discover')({
  beforeLoad: () => {
    throw redirect({ to: '/search', replace: true });
  },
});
