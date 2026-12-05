// pedidos/pedidos.servicio.test.ts — tests unitarios de la máquina de estados

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { PedidosServicio } from './pedidos.servicio.js';
import type { PedidosRepositorio } from './pedidos.repositorio.js';
import type { Pedido } from '../tipos.js';

function crearRepositorioMock(): PedidosRepositorio {
  return {
    buscarPorId: vi.fn(),
    actualizarEstado: vi.fn(),
  } as unknown as PedidosRepositorio;
}

describe('PedidosServicio.actualizarEstado', () => {
  let repositorio: PedidosRepositorio;
  let servicio: PedidosServicio;

  const COOPERATIVA_ID = 1;

  beforeEach(() => {
    repositorio = crearRepositorioMock();
    servicio = new PedidosServicio(repositorio);
  });

  it('devuelve 404 si el pedido no existe', async () => {
    vi.mocked(repositorio.buscarPorId).mockResolvedValue(null);

    const resultado = await servicio.actualizarEstado(999, 'preparado', COOPERATIVA_ID);

    expect(resultado.ok).toBe(false);
    if (!resultado.ok) {
      expect(resultado.codigo).toBe(404);
    }
  });

  it('devuelve 403 si el pedido pertenece a otra cooperativa', async () => {
    const pedidoAjena: Pedido = {
      id: 1,
      cooperativa_id: 99, // distinta a COOPERATIVA_ID
      estado: 'recibido',
      creado_en: new Date(),
    };
    vi.mocked(repositorio.buscarPorId).mockResolvedValue(pedidoAjena);

    const resultado = await servicio.actualizarEstado(1, 'preparado', COOPERATIVA_ID);

    expect(resultado.ok).toBe(false);
    if (!resultado.ok) {
      expect(resultado.codigo).toBe(403);
    }
  });

  it('devuelve 400 en transición inválida: recibido → entregado', async () => {
    const pedido: Pedido = {
      id: 1,
      cooperativa_id: COOPERATIVA_ID,
      estado: 'recibido',
      creado_en: new Date(),
    };
    vi.mocked(repositorio.buscarPorId).mockResolvedValue(pedido);

    const resultado = await servicio.actualizarEstado(1, 'entregado', COOPERATIVA_ID);

    expect(resultado.ok).toBe(false);
    if (!resultado.ok) {
      expect(resultado.codigo).toBe(400);
    }
  });

  it('devuelve 400 en transición inválida: entregado → preparado (retroceso)', async () => {
    const pedido: Pedido = {
      id: 1,
      cooperativa_id: COOPERATIVA_ID,
      estado: 'entregado',
      creado_en: new Date(),
    };
    vi.mocked(repositorio.buscarPorId).mockResolvedValue(pedido);

    const resultado = await servicio.actualizarEstado(1, 'preparado', COOPERATIVA_ID);

    expect(resultado.ok).toBe(false);
    if (!resultado.ok) {
      expect(resultado.codigo).toBe(400);
    }
  });

  it('avanza correctamente: recibido → preparado', async () => {
    const pedido: Pedido = {
      id: 1,
      cooperativa_id: COOPERATIVA_ID,
      estado: 'recibido',
      creado_en: new Date(),
    };
    const pedidoActualizado: Pedido = { ...pedido, estado: 'preparado' };

    vi.mocked(repositorio.buscarPorId).mockResolvedValue(pedido);
    vi.mocked(repositorio.actualizarEstado).mockResolvedValue(pedidoActualizado);

    const resultado = await servicio.actualizarEstado(1, 'preparado', COOPERATIVA_ID);

    expect(resultado.ok).toBe(true);
    if (resultado.ok) {
      expect(resultado.pedido.estado).toBe('preparado');
    }
  });

  it('avanza correctamente: preparado → entregado', async () => {
    const pedido: Pedido = {
      id: 1,
      cooperativa_id: COOPERATIVA_ID,
      estado: 'preparado',
      creado_en: new Date(),
    };
    const pedidoActualizado: Pedido = { ...pedido, estado: 'entregado' };

    vi.mocked(repositorio.buscarPorId).mockResolvedValue(pedido);
    vi.mocked(repositorio.actualizarEstado).mockResolvedValue(pedidoActualizado);

    const resultado = await servicio.actualizarEstado(1, 'entregado', COOPERATIVA_ID);

    expect(resultado.ok).toBe(true);
    if (resultado.ok) {
      expect(resultado.pedido.estado).toBe('entregado');
    }
  });

  it('no permite avanzar desde entregado (estado terminal)', async () => {
    const pedido: Pedido = {
      id: 1,
      cooperativa_id: COOPERATIVA_ID,
      estado: 'entregado',
      creado_en: new Date(),
    };
    vi.mocked(repositorio.buscarPorId).mockResolvedValue(pedido);

    // Cualquier estado destino es inválido desde 'entregado'
    const resultado = await servicio.actualizarEstado(1, 'entregado', COOPERATIVA_ID);

    expect(resultado.ok).toBe(false);
    if (!resultado.ok) {
      expect(resultado.codigo).toBe(400);
    }
  });
});
