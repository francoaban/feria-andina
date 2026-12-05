// ventas/ventas.controlador.ts — handler HTTP para el panel de ventas

import type { Request, Response } from 'express';
import type { VentasRepositorio } from './ventas.repositorio.js';

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

function esFechaISO(valor: unknown): valor is string {
  return typeof valor === 'string' && ISO_DATE_RE.test(valor);
}

export class VentasControlador {
  constructor(private readonly repositorio: VentasRepositorio) {}

  obtenerVentas = async (req: Request, res: Response): Promise<void> => {
    const usuario = req.usuario;
    if (usuario === undefined) {
      res.status(401).json({ error: 'No autenticado' });
      return;
    }

    const { desde, hasta } = req.query;

    // Validar formato de fechas si se proveen
    if (desde !== undefined && !esFechaISO(desde)) {
      res.status(400).json({ error: 'Parámetro "desde" debe ser una fecha ISO (YYYY-MM-DD)' });
      return;
    }

    if (hasta !== undefined && !esFechaISO(hasta)) {
      res.status(400).json({ error: 'Parámetro "hasta" debe ser una fecha ISO (YYYY-MM-DD)' });
      return;
    }

    const ventas = await this.repositorio.obtenerVentas({
      cooperativa_id: usuario.cooperativa_id,
      desde: esFechaISO(desde) ? desde : null,
      hasta: esFechaISO(hasta) ? hasta : null,
    });

    res.status(200).json(ventas);
  };
}
