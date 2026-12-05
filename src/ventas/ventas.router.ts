// ventas/ventas.router.ts — rutas del panel de ventas

import { Router } from 'express';
import { autenticar } from '../middleware/autenticar.js';
import { pool } from '../db.js';
import { VentasRepositorio } from './ventas.repositorio.js';
import { VentasControlador } from './ventas.controlador.js';

const repositorio = new VentasRepositorio(pool);
const controlador = new VentasControlador(repositorio);

export const ventasRouter = Router();

// RF5 — GET /ventas
ventasRouter.get('/', autenticar, controlador.obtenerVentas);
