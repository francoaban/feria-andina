// productos/productos.controlador.ts — handlers HTTP para RF1 y RF2

import type { Request, Response } from 'express';
import type { ProductosServicio } from './productos.servicio.js';

export class ProductosControlador {
  constructor(private readonly servicio: ProductosServicio) {}

  // GET /productos
  listar = async (req: Request, res: Response): Promise<void> => {
    const usuario = req.usuario;
    if (usuario === undefined) {
      res.status(401).json({ error: 'No autenticado' });
      return;
    }

    const productos = await this.servicio.listar(usuario.cooperativa_id);
    res.status(200).json(productos);
  };

  // POST /productos
  crear = async (req: Request, res: Response): Promise<void> => {
    const usuario = req.usuario;
    if (usuario === undefined) {
      res.status(401).json({ error: 'No autenticado' });
      return;
    }

    const { nombre, precio, stock } = req.body as {
      nombre: unknown;
      precio: unknown;
      stock: unknown;
    };

    if (typeof nombre !== 'string') {
      res.status(400).json({ error: 'El campo "nombre" es requerido y debe ser texto' });
      return;
    }
    if (typeof precio !== 'number') {
      res.status(400).json({ error: 'El campo "precio" es requerido y debe ser numérico' });
      return;
    }
    if (typeof stock !== 'number' || !Number.isInteger(stock)) {
      res.status(400).json({ error: 'El campo "stock" es requerido y debe ser un entero' });
      return;
    }

    const resultado = await this.servicio.crear(usuario.cooperativa_id, {
      nombre,
      precio,
      stock,
    });

    if (!resultado.ok) {
      res.status(resultado.codigo).json({ error: resultado.error });
      return;
    }

    res.status(201).json(resultado.datos);
  };

  // PATCH /productos/:id
  actualizar = async (req: Request, res: Response): Promise<void> => {
    const usuario = req.usuario;
    if (usuario === undefined) {
      res.status(401).json({ error: 'No autenticado' });
      return;
    }

    const id = parseInt(req.params['id'] ?? '', 10);
    if (isNaN(id)) {
      res.status(400).json({ error: 'ID de producto inválido' });
      return;
    }

    const body = req.body as {
      nombre?: unknown;
      precio?: unknown;
      stock?: unknown;
      activo?: unknown;
    };

    // Validar tipos de cada campo opcional
    if (body.nombre !== undefined && typeof body.nombre !== 'string') {
      res.status(400).json({ error: '"nombre" debe ser texto' });
      return;
    }
    if (body.precio !== undefined && typeof body.precio !== 'number') {
      res.status(400).json({ error: '"precio" debe ser numérico' });
      return;
    }
    if (body.stock !== undefined && (typeof body.stock !== 'number' || !Number.isInteger(body.stock))) {
      res.status(400).json({ error: '"stock" debe ser un entero' });
      return;
    }
    if (body.activo !== undefined && typeof body.activo !== 'boolean') {
      res.status(400).json({ error: '"activo" debe ser booleano' });
      return;
    }

    // Construimos el objeto con guardas explícitas para satisfacer exactOptionalPropertyTypes
    type CamposActualizar = Parameters<ProductosServicio['actualizar']>[2];
    const camposActualizar: CamposActualizar = {};
    if (typeof body.nombre === 'string') camposActualizar.nombre = body.nombre;
    if (typeof body.precio === 'number') camposActualizar.precio = body.precio;
    if (typeof body.stock === 'number') camposActualizar.stock = body.stock;
    if (typeof body.activo === 'boolean') camposActualizar.activo = body.activo;

    const resultado = await this.servicio.actualizar(id, usuario.cooperativa_id, camposActualizar);

    if (!resultado.ok) {
      res.status(resultado.codigo).json({ error: resultado.error });
      return;
    }

    res.status(200).json(resultado.datos);
  };
}
