// pedidos/pedidos.servicio.ts — lógica de negocio para pedidos

import type { EstadoPedido, Pedido } from '../tipos.js';
import { TRANSICIONES_VALIDAS } from '../tipos.js';
import type { PedidosRepositorio } from './pedidos.repositorio.js';

export type ResultadoActualizarEstado =
  | { ok: true; pedido: Pedido }
  | { ok: false; codigo: 400 | 403 | 404; error: string };

export class PedidosServicio {
  constructor(private readonly repositorio: PedidosRepositorio) {}

  async actualizarEstado(
    pedidoId: number,
    nuevoEstado: EstadoPedido,
    cooperativaId: number,
  ): Promise<ResultadoActualizarEstado> {
    const pedido = await this.repositorio.buscarPorId(pedidoId);

    // 404 genérico — no diferenciamos si existe o no para evitar enumeración de ids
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
