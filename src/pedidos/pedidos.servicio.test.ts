// pedidos/pedidos.servicio.test.ts — tests unitarios RF3 y RF4

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { PedidosServicio } from './pedidos.servicio.js';
import type { PedidosRepositorio } from './pedidos.repositorio.js';
import type { Pedido, LineaPedido } from '../tipos.js';

function crearRepositorioMock(): PedidosRepositorio {
  return {
    buscarPorId: vi.fn(),
    actualizarEstado: vi.fn(),
    crearConLineas: vi.fn(),
  } as unknown as PedidosRepositorio;
}

const COOPERATIVA_ID = 1;

// ============================================================
// RF3 — crear pedido
// ============================================================
describe('PedidosServicio.crear', () => {
  let repositorio: PedidosRepositorio;
  let servicio: PedidosServicio;

  beforeEach(() => {
    repositorio = crearRepositorioMock();
    servicio = new PedidosServicio(repositorio);
  });

  it('devuelve 400 si las líneas están vacías', async () => {
    const resultado = await servicio.crear(COOPERATIVA_ID, []);
    expect(resultado.ok).toBe(false);
    if (!resultado.ok) expect(resultado.codigo).toBe(400);
  });

  it('devuelve 400 si hay producto_id duplicado en el pedido', async () => {
    const resultado = await servicio.crear(COOPERATIVA_ID, [
      { producto_id: 1, cantidad: 2 },
      { producto_id: 1, cantidad: 3 },
    ]);
    expect(resultado.ok).toBe(false);
    if (!resultado.ok) expect(resultado.codigo).toBe(400);
  });

  it('devuelve 400 si cantidad es 0 o negativa', async () => {
    const resultado = await servicio.crear(COOPERATIVA_ID, [
      { producto_id: 1, cantidad: 0 },
    ]);
    expect(resultado.ok).toBe(false);
    if (!resultado.ok) expect(resultado.codigo).toBe(400);
  });

  it('devuelve 409 si el repositorio indica stock insuficiente', async () => {
    vi.mocked(repositorio.crearConLineas).mockResolvedValue({
      stockInsuficiente: 'Stock insuficiente para "Aguayo": disponible 2, solicitado 5',
    });

    const resultado = await servicio.crear(COOPERATIVA_ID, [
      { producto_id: 1, cantidad: 5 },
    ]);

    expect(resultado.ok).toBe(false);
    if (!resultado.ok) expect(resultado.codigo).toBe(409);
  });

  it('crea el pedido correctamente cuando hay stock', async () => {
    const pedidoMock: Pedido = {
      id: 1,
      cooperativa_id: COOPERATIVA_ID,
      estado: 'recibido',
      creado_en: new Date(),
    };
    const lineasMock: LineaPedido[] = [
      { producto_id: 1, cantidad: 2, precio_unitario: 2500 },
    ];

    vi.mocked(repositorio.crearConLineas).mockResolvedValue({
      pedido: pedidoMock,
      lineas: lineasMock,
    });

    const resultado = await servicio.crear(COOPERATIVA_ID, [
      { producto_id: 1, cantidad: 2 },
    ]);

    expect(resultado.ok).toBe(true);
    if (resultado.ok) {
      expect(resultado.pedido.estado).toBe('recibido');
      expect(resultado.lineas).toHaveLength(1);
    }
  });
});

// ============================================================
// RF4 — actualizar estado
// ============================================================
describe('PedidosServicio.actualizarEstado', () => {
  let repositorio: PedidosRepositorio;
  let servicio: PedidosServicio;

  beforeEach(() => {
    repositorio = crearRepositorioMock();
    servicio = new PedidosServicio(repositorio);
  });

  it('devuelve 404 si el pedido no existe', async () => {
    vi.mocked(repositorio.buscarPorId).mockResolvedValue(null);
    const resultado = await servicio.actualizarEstado(999, 'preparado', COOPERATIVA_ID);
    expect(resultado.ok).toBe(false);
    if (!resultado.ok) expect(resultado.codigo).toBe(404);
  });

  it('devuelve 403 si el pedido pertenece a otra cooperativa', async () => {
    vi.mocked(repositorio.buscarPorId).mockResolvedValue({
      id: 1, cooperativa_id: 99, estado: 'recibido', creado_en: new Date(),
    });
    const resultado = await servicio.actualizarEstado(1, 'preparado', COOPERATIVA_ID);
    expect(resultado.ok).toBe(false);
    if (!resultado.ok) expect(resultado.codigo).toBe(403);
  });

  it('devuelve 400 en transición inválida: recibido → entregado', async () => {
    vi.mocked(repositorio.buscarPorId).mockResolvedValue({
      id: 1, cooperativa_id: COOPERATIVA_ID, estado: 'recibido', creado_en: new Date(),
    });
    const resultado = await servicio.actualizarEstado(1, 'entregado', COOPERATIVA_ID);
    expect(resultado.ok).toBe(false);
    if (!resultado.ok) expect(resultado.codigo).toBe(400);
  });

  it('devuelve 400 desde estado terminal: entregado → cualquiera', async () => {
    vi.mocked(repositorio.buscarPorId).mockResolvedValue({
      id: 1, cooperativa_id: COOPERATIVA_ID, estado: 'entregado', creado_en: new Date(),
    });
    const resultado = await servicio.actualizarEstado(1, 'entregado', COOPERATIVA_ID);
    expect(resultado.ok).toBe(false);
    if (!resultado.ok) expect(resultado.codigo).toBe(400);
  });

  it('avanza correctamente: recibido → preparado', async () => {
    const pedido: Pedido = { id: 1, cooperativa_id: COOPERATIVA_ID, estado: 'recibido', creado_en: new Date() };
    vi.mocked(repositorio.buscarPorId).mockResolvedValue(pedido);
    vi.mocked(repositorio.actualizarEstado).mockResolvedValue({ ...pedido, estado: 'preparado' });
    const resultado = await servicio.actualizarEstado(1, 'preparado', COOPERATIVA_ID);
    expect(resultado.ok).toBe(true);
    if (resultado.ok) expect(resultado.pedido.estado).toBe('preparado');
  });

  it('avanza correctamente: preparado → entregado', async () => {
    const pedido: Pedido = { id: 1, cooperativa_id: COOPERATIVA_ID, estado: 'preparado', creado_en: new Date() };
    vi.mocked(repositorio.buscarPorId).mockResolvedValue(pedido);
    vi.mocked(repositorio.actualizarEstado).mockResolvedValue({ ...pedido, estado: 'entregado' });
    const resultado = await servicio.actualizarEstado(1, 'entregado', COOPERATIVA_ID);
    expect(resultado.ok).toBe(true);
    if (resultado.ok) expect(resultado.pedido.estado).toBe('entregado');
  });
});
