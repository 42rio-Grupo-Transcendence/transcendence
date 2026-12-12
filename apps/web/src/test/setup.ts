import '@testing-library/jest-dom/vitest';

Object.defineProperty(window, 'scrollTo', {
  writable: true,
  value: () => {},
});

Object.defineProperty(window, 'matchMedia', {
  writable: true,
  value: (query: string) => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: () => {},
    removeListener: () => {},
    addEventListener: () => {},
    removeEventListener: () => {},
    dispatchEvent: () => {},
  }),
});

// Member pages require a session (see src/lib/session.ts). Tests run without the
// API, so /api/auth/me answers with a demo user and other API calls fail loudly.
const DEMO_USER = { id: 'demo', username: 'ana', email: 'ana@exemplo.com' };

globalThis.fetch = vi.fn(async (input: RequestInfo | URL) => {
  const url = typeof input === 'string' ? input : input.toString();
  if (url.endsWith('/api/auth/me')) {
    return new Response(JSON.stringify(DEMO_USER), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  }
  return new Response(null, { status: 503 });
}) as typeof fetch;
