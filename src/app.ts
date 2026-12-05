// app.ts — configuración de Express (sin escuchar, para tests)

import express from 'express';
import { pedidosRouter } from './pedidos/pedidos.router.js';
import { ventasRouter } from './ventas/ventas.router.js';

export const app = express();

app.use(express.json());

app.use('/pedidos', pedidosRouter);
app.use('/ventas', ventasRouter);

// Health check
app.get('/health', (_req, res) => {
  res.json({ estado: 'ok' });
});
