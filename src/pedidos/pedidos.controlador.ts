// pedidos/pedidos.controlador.ts — handlers HTTP para RF3 y RF4

import type { Request, Response } from 'express';
import type { EstadoPedido } from '../tipos.js';
import type { PedidosServicio } from './pedidos.servicio.js';

const ESTADOS_VALIDOS: EstadoPedido[] = ['preparado', 'entregado'];

function esEstadoValido(valor: unknown): valor is EstadoPedido {
  return typeof valor === 'string' && (ESTADOS_VALIDOS as string[]).includes(valor);
}

type LineaInput = { producto_id: unknown; cantidad: unknown };

export class PedidosControlador {
  constructor(private readonly servicio: PedidosServicio) {}

  // POST /pedidos — RF3
  crear = async (req: Request, res: Response): Promise<void> => {
    const usuario = req.usuario;
    if (usuario === undefined) {
      res.status(401).json({ error: 'No autenticado' });
      return;
    }

    const { lineas } = req.body as { lineas: unknown };

    if (!Array.isArray(lineas) || lineas.length === 0) {
      res.status(400).json({ error: 'El campo "lineas" debe ser un arreglo no vacío' });
      return;
    }

    // Validar forma de cada línea
    const lineasValidadas: { producto_id: number; cantidad: number }[] = [];
    for (const linea of lineas as LineaInput[]) {
      if (typeof linea.producto_id !== 'number' || !Number.isInteger(linea.producto_id)) {
        res.status(400).json({ error: '"producto_id" debe ser un entero en cada línea' });
        return;
      }
      if (typeof linea.cantidad !== 'number' || !Number.isInteger(linea.cantidad) || linea.cantidad <= 0) {
        res.status(400).json({ error: '"cantidad" debe ser un entero positivo en cada línea' });
        return;
      }
      lineasValidadas.push({ producto_id: linea.producto_id, cantidad: linea.cantidad });
    }

    const resultado = await this.servicio.crear(usuario.cooperativa_id, lineasValidadas);

    if (!resultado.ok) {
      res.status(resultado.codigo).json({ error: resultado.error });
      return;
    }

    res.status(201).json({ ...resultado.pedido, lineas: resultado.lineas });
  };

  // PATCH /pedidos/:id/estado — RF4
  actualizarEstado = async (req: Request, res: Response): Promise<void> => {
    const usuario = req.usuario;
    if (usuario === undefined) {
      res.status(401).json({ error: 'No autenticado' });
      return;
    }

    const pedidoId = parseInt(req.params['id'] ?? '', 10);
    if (isNaN(pedidoId)) {
      res.status(400).json({ error: 'ID de pedido inválido' });
      return;
    }

    const { estado } = req.body as { estado: unknown };
    if (!esEstadoValido(estado)) {
      res.status(400).json({
        error: `Estado inválido. Valores permitidos: ${ESTADOS_VALIDOS.join(', ')}`,
      });
      return;
    }

    const resultado = await this.servicio.actualizarEstado(
      pedidoId,
      estado,
      usuario.cooperativa_id,
    );

    if (!resultado.ok) {
      res.status(resultado.codigo).json({ error: resultado.error });
      return;
    }

    res.status(200).json(resultado.pedido);
  };
}
