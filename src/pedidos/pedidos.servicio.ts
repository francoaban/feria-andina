// pedidos/pedidos.servicio.ts — lógica de negocio para RF3 y RF4

import type { EstadoPedido, Pedido, LineaPedido } from '../tipos.js';
import { TRANSICIONES_VALIDAS } from '../tipos.js';
import type { PedidosRepositorio } from './pedidos.repositorio.js';

export type ResultadoActualizarEstado =
  | { ok: true; pedido: Pedido }
  | { ok: false; codigo: 400 | 403 | 404; error: string };

export type ResultadoCrearPedido =
  | { ok: true; pedido: Pedido; lineas: LineaPedido[] }
  | { ok: false; codigo: 400 | 409; error: string };

export class PedidosServicio {
  constructor(private readonly repositorio: PedidosRepositorio) {}

  // RF3 — crear pedido con validación de stock
  async crear(
    cooperativa_id: number,
    lineas: { producto_id: number; cantidad: number }[],
  ): Promise<ResultadoCrearPedido> {
    if (lineas.length === 0) {
      return { ok: false, codigo: 400, error: 'El pedido debe tener al menos una línea' };
    }

    // Validar que no haya producto_id duplicado en el mismo pedido
    const idsUnicos = new Set(lineas.map((l) => l.producto_id));
    if (idsUnicos.size !== lineas.length) {
      return { ok: false, codigo: 400, error: 'No se puede repetir el mismo producto en el pedido' };
    }

    for (const linea of lineas) {
      if (!Number.isInteger(linea.cantidad) || linea.cantidad <= 0) {
        return { ok: false, codigo: 400, error: `La cantidad de producto ${linea.producto_id} debe ser un entero positivo` };
      }
    }

    const resultado = await this.repositorio.crearConLineas(cooperativa_id, lineas);

    if ('stockInsuficiente' in resultado) {
      return { ok: false, codigo: 409, error: resultado.stockInsuficiente };
    }

    return { ok: true, pedido: resultado.pedido, lineas: resultado.lineas };
  }

  // RF4 — avanzar estado del pedido
  async actualizarEstado(
    pedidoId: number,
    nuevoEstado: EstadoPedido,
    cooperativaId: number,
  ): Promise<ResultadoActualizarEstado> {
    const pedido = await this.repositorio.buscarPorId(pedidoId);

    if (pedido === null) {
      return { ok: false, codigo: 404, error: 'Pedido no encontrado' };
    }

    // 403 si pertenece a otra cooperativa
    if (pedido.cooperativa_id !== cooperativaId) {
      return { ok: false, codigo: 403, error: 'Sin acceso a este pedido' };
    }

    // Validar transición de estado
    const transicionPermitida = TRANSICIONES_VALIDAS[pedido.estado];
    if (transicionPermitida !== nuevoEstado) {
      return {
        ok: false,
        codigo: 400,
        error: `Transición inválida: ${pedido.estado} → ${nuevoEstado}. Permitida: ${pedido.estado} → ${transicionPermitida ?? 'ninguna'}`,
      };
    }

    const pedidoActualizado = await this.repositorio.actualizarEstado(pedidoId, nuevoEstado);

    if (pedidoActualizado === null) {
      return { ok: false, codigo: 404, error: 'Pedido no encontrado' };
    }

    return { ok: true, pedido: pedidoActualizado };
  }
}
