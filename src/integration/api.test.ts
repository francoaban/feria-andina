// integration/api.test.ts — tests de integración HTTP con fetch nativo (Node 22)
// Levantan la app en un puerto aleatorio y disparan requests reales.
// No usan base de datos: el middleware de autenticación y las rutas se
// validan end-to-end sin llegar al repositorio.

import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { createServer } from 'node:http';
import type { Server } from 'node:http';
import jwt from 'jsonwebtoken';
import { app } from '../app.js';

// ── helpers ──────────────────────────────────────────────────────────────────

const JWT_SECRET = 'secreto-de-test-integracion';

function tokenValido(cooperativa_id = 1): string {
  return jwt.sign(
    { id: 1, rol: 'cooperativa', cooperativa_id },
    JWT_SECRET,
    { expiresIn: '1h' },
  );
}

async function request(
  server: Server,
  method: string,
  path: string,
  opts: { token?: string; body?: unknown } = {},
): Promise<{ status: number; body: unknown }> {
  const address = server.address();
  if (!address || typeof address === 'string') throw new Error('Puerto no disponible');
  const url = `http://127.0.0.1:${address.port}${path}`;

  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (opts.token) headers['Authorization'] = `Bearer ${opts.token}`;

  const init: RequestInit = { method, headers };
  if (opts.body !== undefined) init.body = JSON.stringify(opts.body);

  const res = await fetch(url, init);

  const body: unknown = await res.json().catch(() => null);
  return { status: res.status, body };
}

// ── setup / teardown ─────────────────────────────────────────────────────────

let server: Server;

beforeAll(() => {
  process.env['JWT_SECRET'] = JWT_SECRET;
  return new Promise<void>((resolve) => {
    server = createServer(app);
    server.listen(0, '127.0.0.1', resolve); // puerto 0 = aleatorio
  });
});

afterAll(() => {
  return new Promise<void>((resolve, reject) => {
    server.close((err) => (err ? reject(err) : resolve()));
  });
});

// ── Test 1: Health check ──────────────────────────────────────────────────────

describe('GET /health', () => {
  it('responde 200 con estado ok sin token', async () => {
    const { status, body } = await request(server, 'GET', '/health');

    expect(status).toBe(200);
    expect(body).toEqual({ estado: 'ok' });
  });
});

// ── Test 2: Autenticación — protección de endpoints ──────────────────────────

describe('Autenticación (middleware autenticar)', () => {
  it('GET /productos sin token devuelve 401', async () => {
    const { status, body } = await request(server, 'GET', '/productos');

    expect(status).toBe(401);
    expect(body).toHaveProperty('error');
  });

  it('GET /productos con token inválido devuelve 401', async () => {
    const { status, body } = await request(server, 'GET', '/productos', {
      token: 'esto.no.es.un.jwt',
    });

    expect(status).toBe(401);
    expect(body).toHaveProperty('error');
  });

  it('GET /ventas sin token devuelve 401', async () => {
    const { status } = await request(server, 'GET', '/ventas');
    expect(status).toBe(401);
  });

  it('POST /pedidos sin token devuelve 401', async () => {
    const { status } = await request(server, 'POST', '/pedidos', {
      body: { lineas: [] },
    });
    expect(status).toBe(401);
  });
});

// ── Test 3: Validación de body — POST /productos ──────────────────────────────

describe('POST /productos — validación de body', () => {
  it('devuelve 400 si falta nombre', async () => {
    const { status, body } = await request(server, 'POST', '/productos', {
      token: tokenValido(),
      body: { precio: 100, stock: 10 },
    });

    expect(status).toBe(400);
    expect(body).toHaveProperty('error');
  });

  it('devuelve 400 si precio no es número', async () => {
    const { status, body } = await request(server, 'POST', '/productos', {
      token: tokenValido(),
      body: { nombre: 'Aguayo', precio: 'caro', stock: 5 },
    });

    expect(status).toBe(400);
    expect(body).toHaveProperty('error');
  });

  it('devuelve 400 si stock no es entero', async () => {
    const { status, body } = await request(server, 'POST', '/productos', {
      token: tokenValido(),
      body: { nombre: 'Aguayo', precio: 100, stock: 1.5 },
    });

    expect(status).toBe(400);
    expect(body).toHaveProperty('error');
  });
});

// ── Test 4: Validación de body — POST /pedidos ────────────────────────────────

describe('POST /pedidos — validación de body', () => {
  it('devuelve 400 si lineas está vacío', async () => {
    const { status, body } = await request(server, 'POST', '/pedidos', {
      token: tokenValido(),
      body: { lineas: [] },
    });

    expect(status).toBe(400);
    expect(body).toHaveProperty('error');
  });

  it('devuelve 400 si cantidad es 0', async () => {
    const { status, body } = await request(server, 'POST', '/pedidos', {
      token: tokenValido(),
      body: { lineas: [{ producto_id: 1, cantidad: 0 }] },
    });

    expect(status).toBe(400);
    expect(body).toHaveProperty('error');
  });

  it('devuelve 400 si producto_id no es entero', async () => {
    const { status, body } = await request(server, 'POST', '/pedidos', {
      token: tokenValido(),
      body: { lineas: [{ producto_id: 'abc', cantidad: 1 }] },
    });

    expect(status).toBe(400);
    expect(body).toHaveProperty('error');
  });
});

// ── Test 5: Validación de parámetros — GET /ventas ───────────────────────────

describe('GET /ventas — validación de fechas', () => {
  it('devuelve 400 si "desde" no es formato ISO', async () => {
    const { status, body } = await request(server, 'GET', '/ventas?desde=01-12-2024', {
      token: tokenValido(),
    });

    expect(status).toBe(400);
    expect(body).toHaveProperty('error');
  });

  it('devuelve 400 si "hasta" no es formato ISO', async () => {
    const { status, body } = await request(server, 'GET', '/ventas?hasta=diciembre', {
      token: tokenValido(),
    });

    expect(status).toBe(400);
    expect(body).toHaveProperty('error');
  });
});
