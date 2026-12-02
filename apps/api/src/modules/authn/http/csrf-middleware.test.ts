import { Hono } from 'hono';
import { describe, expect, it } from 'vitest';
import { AppError } from '../../../shared/errors.js';
import { createCsrfOriginMiddleware } from './csrf-middleware.js';

function createCsrfTestApp() {
  const app = new Hono();

  app.onError((err, c) => {
    if (err instanceof AppError) {
      return c.json(
        { error: { code: err.code, message: err.message } },
        err.statusCode as 400 | 401 | 403 | 404 | 409 | 422 | 429 | 500,
      );
    }
    return c.json({ error: { code: 'INTERNAL_ERROR', message: 'Unexpected error' } }, 500);
  });

  app.use(
    '/api/v1/*',
    createCsrfOriginMiddleware(['http://localhost:3000', 'http://localhost:8787']),
  );

  app.get('/api/v1/ping', (c) => c.json({ ok: true }, 200));
  app.post('/api/v1/mutate', (c) => c.json({ ok: true }, 200));

  return app;
}

describe('createCsrfOriginMiddleware', () => {
  it('allows safe methods regardless of Origin', async () => {
    const app = createCsrfTestApp();
    const res = await app.request('/api/v1/ping', {
      method: 'GET',
      headers: { cookie: 'qrew.session_token=abc' },
    });
    expect(res.status).toBe(200);
  });

  it('blocks cross-site Sec-Fetch-Site on state-changing requests', async () => {
    const app = createCsrfTestApp();
    const res = await app.request('/api/v1/mutate', {
      method: 'POST',
      headers: {
        origin: 'http://localhost:3000',
        'sec-fetch-site': 'cross-site',
        cookie: 'qrew.session_token=abc',
      },
    });
    expect(res.status).toBe(403);
    expect(await res.json()).toMatchObject({ error: { code: 'INVALID_ORIGIN' } });
  });

  it('blocks untrusted Origin and null Origin on state-changing requests', async () => {
    const app = createCsrfTestApp();

    const evilRes = await app.request('/api/v1/mutate', {
      method: 'POST',
      headers: {
        origin: 'https://evil.example',
        cookie: 'qrew.session_token=abc',
      },
    });
    expect(evilRes.status).toBe(403);

    const nullOriginRes = await app.request('/api/v1/mutate', {
      method: 'POST',
      headers: {
        origin: 'null',
        cookie: 'qrew.session_token=abc',
      },
    });
    expect(nullOriginRes.status).toBe(403);
  });

  it('blocks cookie-authenticated mutating requests when Origin and Referer are both missing', async () => {
    const app = createCsrfTestApp();
    const res = await app.request('/api/v1/mutate', {
      method: 'POST',
      headers: {
        cookie: 'qrew.session_token=abc',
      },
    });
    expect(res.status).toBe(403);
    expect(await res.json()).toMatchObject({ error: { code: 'INVALID_ORIGIN' } });
  });

  it('allows trusted Origin and trusted Referer on mutating requests', async () => {
    const app = createCsrfTestApp();

    const originRes = await app.request('/api/v1/mutate', {
      method: 'POST',
      headers: {
        origin: 'http://localhost:3000',
        'sec-fetch-site': 'same-origin',
        cookie: 'qrew.session_token=abc',
      },
    });
    expect(originRes.status).toBe(200);

    const refererRes = await app.request('/api/v1/mutate', {
      method: 'POST',
      headers: {
        referer: 'http://localhost:3000/dashboard?tab=1',
        cookie: 'qrew.session_token=abc',
      },
    });
    expect(refererRes.status).toBe(200);
  });

  it('allows cookieless requests without Origin/Referer to reach auth middleware for 401', async () => {
    const app = createCsrfTestApp();
    const res = await app.request('/api/v1/mutate', {
      method: 'POST',
    });
    expect(res.status).toBe(200);
  });
});
