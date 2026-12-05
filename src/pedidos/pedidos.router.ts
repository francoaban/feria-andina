// pedidos/pedidos.router.ts — rutas de pedidos (RF3 y RF4)

import { Router } from 'express';
import { autenticar } from '../middleware/autenticar.js';
import { pool } from '../db.js';
import { PedidosRepositorio } from './pedidos.repositorio.js';
import { PedidosServicio } from './pedidos.servicio.js';
import { PedidosControlador } from './pedidos.controlador.js';

const repositorio = new PedidosRepositorio(pool);
const servicio = new PedidosServicio(repositorio);
const controlador = new PedidosControlador(servicio);

export const pedidosRouter = Router();

// RF3 — POST /pedidos
pedidosRouter.post('/', autenticar, controlador.crear);

// RF4 — PATCH /pedidos/:id/estado
pedidosRouter.patch('/:id/estado', autenticar, controlador.actualizarEstado);
