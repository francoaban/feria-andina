// productos/productos.repositorio.ts — queries SQL para productos

import type { Pool } from 'pg';
import type { Producto } from '../tipos.js';

type NuevoProducto = {
  cooperativa_id: number;
  nombre: string;
  precio: number;
  stock: number;
};

type ActualizarProducto = {
  nombre?: string;
  precio?: number;
  stock?: number;
  activo?: boolean;
};

export class ProductosRepositorio {
  constructor(private readonly db: Pool) {}

  // RF1 — listar productos activos de la cooperativa
  async listar(cooperativa_id: number): Promise<Producto[]> {
    const resultado = await this.db.query<Producto>(
      `SELECT id, cooperativa_id, nombre, precio, stock, activo
       FROM productos
       WHERE cooperativa_id = $1
         AND activo = true
       ORDER BY nombre`,
      [cooperativa_id],
    );
    return resultado.rows;
  }

  // RF1 — crear producto
  async crear(datos: NuevoProducto): Promise<Producto> {
    const resultado = await this.db.query<Producto>(
      `INSERT INTO productos (cooperativa_id, nombre, precio, stock)
       VALUES ($1, $2, $3, $4)
       RETURNING id, cooperativa_id, nombre, precio, stock, activo`,
      [datos.cooperativa_id, datos.nombre, datos.precio, datos.stock],
    );
    // La inserción siempre devuelve una fila; el cast es seguro
    return resultado.rows[0] as Producto;
  }

  // RF2 — buscar por id (para validar cooperativa antes de actualizar)
  async buscarPorId(id: number): Promise<Producto | null> {
    const resultado = await this.db.query<Producto>(
      `SELECT id, cooperativa_id, nombre, precio, stock, activo
       FROM productos
       WHERE id = $1`,
      [id],
    );
    return resultado.rows[0] ?? null;
  }

  // RF2 — actualizar campos y/o baja lógica (activo = false)
  async actualizar(id: number, campos: ActualizarProducto): Promise<Producto | null> {
    // Construimos SET dinámicamente solo con los campos presentes,
    // pero usando índices de parámetros para evitar concatenación de valores
    const setClauses: string[] = [];
    const valores: (string | number | boolean)[] = [];
    let idx = 2; // $1 = id

    if (campos.nombre !== undefined) {
      setClauses.push(`nombre = $${idx}`);
      valores.push(campos.nombre);
      idx++;
    }
    if (campos.precio !== undefined) {
      setClauses.push(`precio = $${idx}`);
      valores.push(campos.precio);
      idx++;
    }
    if (campos.stock !== undefined) {
      setClauses.push(`stock = $${idx}`);
      valores.push(campos.stock);
      idx++;
    }
    if (campos.activo !== undefined) {
      setClauses.push(`activo = $${idx}`);
      valores.push(campos.activo);
      idx++;
    }

    if (setClauses.length === 0) return null;

    // Siempre actualizamos la marca de tiempo
    setClauses.push(`actualizado_en = NOW()`);

    const resultado = await this.db.query<Producto>(
      `UPDATE productos
       SET ${setClauses.join(', ')}
       WHERE id = $1
       RETURNING id, cooperativa_id, nombre, precio, stock, activo`,
      [id, ...valores],
    );
    return resultado.rows[0] ?? null;
  }
}
