// productos/productos.servicio.ts — lógica de negocio para RF1 y RF2

import type { Producto } from '../tipos.js';
import type { ProductosRepositorio } from './productos.repositorio.js';

type ResultadoOk<T> = { ok: true; datos: T };
type ResultadoError = { ok: false; codigo: 400 | 403 | 404; error: string };
type Resultado<T> = ResultadoOk<T> | ResultadoError;

type NuevoProductoInput = {
  nombre: string;
  precio: number;
  stock: number;
};

type ActualizarProductoInput = {
  nombre?: string;
  precio?: number;
  stock?: number;
  activo?: boolean;
};

export class ProductosServicio {
  constructor(private readonly repositorio: ProductosRepositorio) {}

  // RF1 — listar
  async listar(cooperativa_id: number): Promise<Producto[]> {
    return this.repositorio.listar(cooperativa_id);
  }

  // RF1 — crear
  async crear(cooperativa_id: number, datos: NuevoProductoInput): Promise<Resultado<Producto>> {
    if (datos.nombre.trim() === '') {
      return { ok: false, codigo: 400, error: 'El nombre del producto es requerido' };
    }
    if (datos.precio < 0) {
      return { ok: false, codigo: 400, error: 'El precio no puede ser negativo' };
    }
    if (datos.stock < 0) {
      return { ok: false, codigo: 400, error: 'El stock no puede ser negativo' };
    }

    const producto = await this.repositorio.crear({
      cooperativa_id,
      nombre: datos.nombre.trim(),
      precio: datos.precio,
      stock: datos.stock,
    });

    return { ok: true, datos: producto };
  }

  // RF2 — actualizar / baja lógica
  async actualizar(
    id: number,
    cooperativa_id: number,
    campos: ActualizarProductoInput,
  ): Promise<Resultado<Producto>> {
    const producto = await this.repositorio.buscarPorId(id);

    if (producto === null) {
      return { ok: false, codigo: 404, error: 'Producto no encontrado' };
    }

    // Validar pertenencia a la cooperativa del JWT
    if (producto.cooperativa_id !== cooperativa_id) {
      return { ok: false, codigo: 403, error: 'Sin acceso a este producto' };
    }

    if (Object.keys(campos).length === 0) {
      return { ok: false, codigo: 400, error: 'Se requiere al menos un campo para actualizar' };
    }

    if (campos.nombre !== undefined && campos.nombre.trim() === '') {
      return { ok: false, codigo: 400, error: 'El nombre no puede estar vacío' };
    }
    if (campos.precio !== undefined && campos.precio < 0) {
      return { ok: false, codigo: 400, error: 'El precio no puede ser negativo' };
    }
    if (campos.stock !== undefined && campos.stock < 0) {
      return { ok: false, codigo: 400, error: 'El stock no puede ser negativo' };
    }

    const camposRepo: Parameters<ProductosRepositorio['actualizar']>[1] = {};
    if (campos.nombre !== undefined) camposRepo.nombre = campos.nombre.trim();
    if (campos.precio !== undefined) camposRepo.precio = campos.precio;
    if (campos.stock !== undefined) camposRepo.stock = campos.stock;
    if (campos.activo !== undefined) camposRepo.activo = campos.activo;

    const actualizado = await this.repositorio.actualizar(id, camposRepo);

    if (actualizado === null) {
      return { ok: false, codigo: 404, error: 'Producto no encontrado' };
    }

    return { ok: true, datos: actualizado };
  }
}
