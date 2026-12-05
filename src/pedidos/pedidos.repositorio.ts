// pedidos/pedidos.repositorio.ts — queries SQL para pedidos

import type { Pool, PoolClient } from 'pg';
import type { EstadoPedido, Pedido, LineaPedido } from '../tipos.js';

type LineaInput = {
  producto_id: number;
  cantidad: number;
};

type ProductoParaStock = {
  id: number;
  stock: number;
  precio: number;
  nombre: string;
};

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
       SET estado = $2, actualizado_en = NOW()
       WHERE id = $1
       RETURNING id, cooperativa_id, estado, creado_en`,
      [id, nuevoEstado],
    );
    return resultado.rows[0] ?? null;
  }

  // RF3 — crear pedido con validación de stock en transacción
  async crearConLineas(
    cooperativa_id: number,
    lineas: LineaInput[],
  ): Promise<{ pedido: Pedido; lineas: LineaPedido[] } | { stockInsuficiente: string }> {
    const cliente: PoolClient = await this.db.connect();

    try {
      await cliente.query('BEGIN');

      // Bloquear filas de stock para evitar condición de carrera
      const ids = lineas.map((l) => l.producto_id);
      const placeholders = ids.map((_, i) => `$${i + 2}`).join(', ');

      const productosRes = await cliente.query<ProductoParaStock>(
        `SELECT id, stock, precio, nombre
         FROM productos
         WHERE id IN (${placeholders})
           AND cooperativa_id = $1
           AND activo = true
         FOR UPDATE`,
        [cooperativa_id, ...ids],
      );

      const productosMap = new Map(productosRes.rows.map((p) => [p.id, p]));

      // Verificar que todos los productos existen y tienen stock
      for (const linea of lineas) {
        const producto = productosMap.get(linea.producto_id);
        if (producto === undefined) {
          await cliente.query('ROLLBACK');
          return {
            stockInsuficiente: `Producto ${linea.producto_id} no encontrado o no pertenece a la cooperativa`,
          };
        }
        if (producto.stock < linea.cantidad) {
          await cliente.query('ROLLBACK');
          return {
            stockInsuficiente: `Stock insuficiente para "${producto.nombre}": disponible ${producto.stock}, solicitado ${linea.cantidad}`,
          };
        }
      }

      // Crear el pedido
      const pedidoRes = await cliente.query<Pedido>(
        `INSERT INTO pedidos (cooperativa_id)
         VALUES ($1)
         RETURNING id, cooperativa_id, estado, creado_en`,
        [cooperativa_id],
      );
      const pedido = pedidoRes.rows[0] as Pedido;

      // Insertar líneas y descontar stock
      const lineasCreadas: LineaPedido[] = [];

      for (const linea of lineas) {
        const producto = productosMap.get(linea.producto_id) as ProductoParaStock;

        const lineaRes = await cliente.query<LineaPedido>(
          `INSERT INTO lineas_pedido (pedido_id, producto_id, cantidad, precio_unitario)
           VALUES ($1, $2, $3, $4)
           RETURNING producto_id, cantidad, precio_unitario`,
          [pedido.id, linea.producto_id, linea.cantidad, producto.precio],
        );
        lineasCreadas.push(lineaRes.rows[0] as LineaPedido);

        // Descontar stock
        await cliente.query(
          `UPDATE productos
           SET stock = stock - $2, actualizado_en = NOW()
           WHERE id = $1`,
          [linea.producto_id, linea.cantidad],
        );
      }

      await cliente.query('COMMIT');
      return { pedido, lineas: lineasCreadas };
    } catch (err) {
      await cliente.query('ROLLBACK');
      throw err;
    } finally {
      cliente.release();
    }
  }
}
