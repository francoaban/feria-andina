// pedidos/pedidos.controlador.ts — handlers HTTP para pedidos

import type { Request, Response } from 'express';
import type { EstadoPedido } from '../tipos.js';
import type { PedidosServicio } from './pedidos.servicio.js';

const ESTADOS_VALIDOS: EstadoPedido[] = ['preparado', 'entregado'];

function esEstadoValido(valor: unknown): valor is EstadoPedido {
  return typeof valor === 'string' && (ESTADOS_VALIDOS as string[]).includes(valor);
}

export class PedidosControlador {
  constructor(private readonly servicio: PedidosServicio) {}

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
