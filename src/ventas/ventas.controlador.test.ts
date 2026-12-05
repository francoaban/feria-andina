// ventas/ventas.controlador.test.ts — tests del endpoint GET /ventas

import { describe, it, expect, vi, beforeEach } from 'vitest';
import type { Request, Response } from 'express';
import { VentasControlador } from './ventas.controlador.js';
import type { VentasRepositorio } from './ventas.repositorio.js';
import type { VentaItem } from '../tipos.js';
import type { PayloadJWT } from '../tipos.js';

function crearRepoMock(): VentasRepositorio {
  return {
    obtenerVentas: vi.fn(),
  } as unknown as VentasRepositorio;
}

function crearReq(overrides: Partial<Request> = {}): Request {
  return {
    usuario: { id: 1, rol: 'cooperativa', cooperativa_id: 1 } satisfies PayloadJWT,
    query: {},
    ...overrides,
  } as unknown as Request;
}

function crearRes(): Response & {
  statusCode: number;
  body: unknown;
} {
  const res = {
    statusCode: 200,
    body: undefined as unknown,
    status(code: number) {
      this.statusCode = code;
      return this;
    },
    json(data: unknown) {
      this.body = data;
      return this;
    },
  };
  return res as unknown as Response & { statusCode: number; body: unknown };
}

describe('VentasControlador.obtenerVentas', () => {
  let repositorio: VentasRepositorio;
  let controlador: VentasControlador;

  beforeEach(() => {
    repositorio = crearRepoMock();
    controlador = new VentasControlador(repositorio);
  });

  it('devuelve 401 si no hay usuario en el request', async () => {
    // Construimos el request sin la propiedad usuario para simular token ausente
    const req = {
      query: {},
    } as unknown as Request;
    const res = crearRes();

    await controlador.obtenerVentas(req, res as unknown as Response);

    expect(res.statusCode).toBe(401);
  });

  it('devuelve 400 si "desde" tiene formato inválido', async () => {
    const req = crearReq({ query: { desde: 'no-es-fecha' } });
    const res = crearRes();

    await controlador.obtenerVentas(req, res as unknown as Response);

    expect(res.statusCode).toBe(400);
  });

  it('devuelve 400 si "hasta" tiene formato inválido', async () => {
    const req = crearReq({ query: { hasta: '2024/12/01' } });
    const res = crearRes();

    await controlador.obtenerVentas(req, res as unknown as Response);

    expect(res.statusCode).toBe(400);
  });

  it('llama al repositorio con cooperativa_id del JWT, no de query params', async () => {
    const ventasMock: VentaItem[] = [];
    vi.mocked(repositorio.obtenerVentas).mockResolvedValue(ventasMock);

    const req = crearReq({ query: {} });
    const res = crearRes();

    await controlador.obtenerVentas(req, res as unknown as Response);

    expect(repositorio.obtenerVentas).toHaveBeenCalledWith({
      cooperativa_id: 1, // del JWT, no de query
      desde: null,
      hasta: null,
    });
    expect(res.statusCode).toBe(200);
  });

  it('pasa los filtros de fecha al repositorio cuando son válidos', async () => {
    const ventasMock: VentaItem[] = [];
    vi.mocked(repositorio.obtenerVentas).mockResolvedValue(ventasMock);

    const req = crearReq({ query: { desde: '2024-01-01', hasta: '2024-03-31' } });
    const res = crearRes();

    await controlador.obtenerVentas(req, res as unknown as Response);

    expect(repositorio.obtenerVentas).toHaveBeenCalledWith({
      cooperativa_id: 1,
      desde: '2024-01-01',
      hasta: '2024-03-31',
    });
  });

  it('devuelve 200 con la lista de ventas', async () => {
    const ventasMock: VentaItem[] = [
      {
        producto_id: 1,
        nombre: 'Aguayo',
        mes: new Date('2024-02-01'),
        total_unidades: 15,
        total_importe: 4500,
      },
    ];
    vi.mocked(repositorio.obtenerVentas).mockResolvedValue(ventasMock);

    const req = crearReq();
    const res = crearRes();

    await controlador.obtenerVentas(req, res as unknown as Response);

    expect(res.statusCode).toBe(200);
    expect(res.body).toEqual(ventasMock);
  });
});
