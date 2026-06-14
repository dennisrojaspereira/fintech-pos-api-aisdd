/**
 * Smoke test — GET /health (KAN-13).
 *
 * Bug: testes anteriores chamavam app.inject() sem aguardar app.ready(),
 * o que causava falhas intermitentes porque o Fastify ainda estava
 * registrando plugins assíncronos (swagger, auth hook, etc.) quando a
 * requisição chegava.
 *
 * Fix: await app.ready() antes de qualquer app.inject(). O servidor é
 * fechado no afterEach para não vazar handles entre testes.
 *
 * Req 8.5: GET /health responde 200 sem autenticação.
 */

import '../setup/env.js';

import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import type { FastifyInstance } from 'fastify';

import { buildServer } from '../../src/server.js';
import { loadEnv } from '../../src/config/env.js';

let app: FastifyInstance;

beforeEach(async () => {
  const env = loadEnv();
  app = await buildServer({ env });
  // Must await ready() so all async plugins (swagger, auth hook, routes)
  // finish registering before the first inject() call — fixes KAN-13 flakiness.
  await app.ready();
});

afterEach(async () => {
  await app.close();
});

describe('GET /health', () => {
  it('returns 200 with status ok and numeric uptime without a token', async () => {
    const response = await app.inject({ method: 'GET', url: '/health' });

    expect(response.statusCode).toBe(200);

    const body = response.json<{ status: string; uptime: number }>();
    expect(body.status).toBe('ok');
    expect(typeof body.uptime).toBe('number');
    expect(body.uptime).toBeGreaterThanOrEqual(0);
  });

  it('returns 200 even when Authorization header is present but invalid', async () => {
    const response = await app.inject({
      method: 'GET',
      url: '/health',
      headers: { authorization: 'Bearer invalid-token' },
    });

    // /health bypasses auth (req 8.5) — must still be 200.
    expect(response.statusCode).toBe(200);
  });
});
