// pedidos/pedidos.repositorio.ts — queries SQL para pedidos

import type { Pool } from 'pg';
import type { EstadoPedido, Pedido } from '../tipos.js';

export class PedidosRepositorio {
  constructor(private readonly db: Pool) {}

  async buscarPorId(id: number): Promise<Pedido | null> {
    const resultado = await this.db.query<Pedido>(
      `SELECT id, cooperativa_id, estado, creado_en
       FROM pedidos
       WHERE id = $1`,
      [id],
    );
    return resultado.rows[0] ?? null;
  }

  async actualizarEstado(id: number, nuevoEstado: EstadoPedido): Promise<Pedido | null> {
    const resultado = await this.db.query<Pedido>(
      `UPDATE pedidos
       SET estado = $2
       WHERE id = $1
       RETURNING id, cooperativa_id, estado, creado_en`,
      [id, nuevoEstado],
    );
    return resultado.rows[0] ?? null;
  }
}
