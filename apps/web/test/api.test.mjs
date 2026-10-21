import assert from 'node:assert/strict';
import { afterEach, test } from 'node:test';
import { ApiError, authApi } from '../src/lib/api.ts';

const originalFetch = globalThis.fetch;
afterEach(() => {
  globalThis.fetch = originalFetch;
});
const user = { id: '1', username: 'reader', email: 'reader@example.com' };
const json = (body, status = 200) => Response.json(body, { status });

function mockResponses(responses) {
  const calls = [];
  globalThis.fetch = async (url, options) => {
    calls.push({ url, options });
    assert.ok(responses.length, 'Unexpected request');
    return responses.shift();
  };
  return calls;
}

test('refreshes an expired session and retries the protected request', async () => {
  const calls = mockResponses([
    json({}, 401),
    json({ message: 'refreshed' }),
    json(user),
  ]);
  assert.deepEqual(await authApi.me(), user);
  assert.deepEqual(
    calls.map(({ url }) => url),
    ['/api/auth/me', '/api/auth/refresh', '/api/auth/me'],
  );
  assert.equal(calls[1].options.method, 'POST');
  assert.ok(calls.every(({ options }) => options.credentials === 'include'));
});

test('does not refresh a valid session', async () => {
  const calls = mockResponses([json(user)]);
  assert.deepEqual(await authApi.me(), user);
  assert.equal(calls.length, 1);
});

test('stops when refresh fails and permits a later refresh attempt', async () => {
  const calls = mockResponses([
    json({}, 401),
    json({}, 401),
    json({}, 401),
    json({}),
    json(user),
  ]);
  await assert.rejects(
    authApi.me(),
    (error) => error instanceof ApiError && error.status === 401,
  );
  assert.deepEqual(await authApi.me(), user);
  assert.equal(calls.length, 5);
});

test('does not loop when the retried request is unauthorized', async () => {
  const calls = mockResponses([json({}, 401), json({}), json({}, 401)]);
  await assert.rejects(authApi.me(), { status: 401 });
  assert.equal(calls.length, 3);
});

test('login and registration errors do not trigger refresh', async () => {
  const calls = mockResponses([json({}, 401), json({}, 409)]);
  await assert.rejects(
    authApi.login({ email: user.email, password: 'invalid' }),
    { status: 401 },
  );
  await assert.rejects(authApi.register({ ...user, password: 'password' }), {
    status: 409,
  });
  assert.equal(calls.length, 2);
});

test('concurrent protected requests share one refresh', async () => {
  let refreshed = false;
  let refreshCalls = 0;
  let releaseRefresh;
  const gate = new Promise((resolve) => {
    releaseRefresh = resolve;
  });
  globalThis.fetch = async (url) => {
    if (url === '/api/auth/refresh') {
      refreshCalls++;
      await gate;
      refreshed = true;
      return json({});
    }
    return refreshed ? json(user) : json({}, 401);
  };
  const first = authApi.me();
  const second = authApi.me();
  await new Promise((resolve) => setImmediate(resolve));
  assert.equal(refreshCalls, 1);
  releaseRefresh();
  assert.deepEqual(await Promise.all([first, second]), [user, user]);
});

test('logout refreshes and preserves POST when retried', async () => {
  const calls = mockResponses([
    json({}, 401),
    json({}),
    new Response(null, { status: 204 }),
  ]);
  assert.equal(await authApi.logout(), undefined);
  assert.equal(calls[2].url, '/api/auth/logout');
  assert.equal(calls[2].options.method, 'POST');
});

test('network errors retain the API error contract', async () => {
  globalThis.fetch = async () => {
    throw new TypeError('offline');
  };
  await assert.rejects(
    authApi.me(),
    (error) => error instanceof ApiError && error.status === 0,
  );
});
