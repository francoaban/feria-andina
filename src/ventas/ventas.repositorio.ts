// ventas/ventas.repositorio.ts — queries SQL para el panel de ventas

import type { Pool } from 'pg';
import type { VentaItem } from '../tipos.js';

type FiltroVentas = {
  cooperativa_id: number;
  desde: string | null;
  hasta: string | null;
};

export class VentasRepositorio {
  constructor(private readonly db: Pool) {}

  async obtenerVentas(filtro: FiltroVentas): Promise<VentaItem[]> {
    // Patrón NULL-safe para filtros opcionales — sin SQL dinámico
    const resultado = await this.db.query<VentaItem>(
      `SELECT
         p.id                                        AS producto_id,
         p.nombre                                    AS nombre,
         DATE_TRUNC('month', pe.creado_en)           AS mes,
         SUM(lp.cantidad)::integer                   AS total_unidades,
         SUM(lp.cantidad * lp.precio_unitario)       AS total_importe
       FROM lineas_pedido  lp
       JOIN productos      p  ON p.id  = lp.producto_id
       JOIN pedidos        pe ON pe.id = lp.pedido_id
       WHERE pe.cooperativa_id = $1
         AND pe.estado IN ('preparado', 'entregado')
         AND ($2::date IS NULL OR pe.creado_en >= $2)
         AND ($3::date IS NULL OR pe.creado_en <  $3::date + INTERVAL '1 day')
       GROUP BY p.id, p.nombre, DATE_TRUNC('month', pe.creado_en)
       ORDER BY mes DESC, total_unidades DESC`,
      [filtro.cooperativa_id, filtro.desde, filtro.hasta],
    );

    return resultado.rows;
  }
}
