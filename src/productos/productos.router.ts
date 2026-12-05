// productos/productos.router.ts — rutas RF1 y RF2

import { Router } from 'express';
import { autenticar } from '../middleware/autenticar.js';
import { pool } from '../db.js';
import { ProductosRepositorio } from './productos.repositorio.js';
import { ProductosServicio } from './productos.servicio.js';
import { ProductosControlador } from './productos.controlador.js';

const repositorio = new ProductosRepositorio(pool);
const servicio = new ProductosServicio(repositorio);
const controlador = new ProductosControlador(servicio);

export const productosRouter = Router();

// RF1 — GET  /productos
productosRouter.get('/', autenticar, controlador.listar);

// RF1 — POST /productos
productosRouter.post('/', autenticar, controlador.crear);

// RF2 — PATCH /productos/:id  (incluye baja lógica con activo: false)
productosRouter.patch('/:id', autenticar, controlador.actualizar);
