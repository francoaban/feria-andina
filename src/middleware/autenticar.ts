// middleware/autenticar.ts — verifica JWT y adjunta payload al request

import type { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import type { PayloadJWT } from '../tipos.js';

// Extiende el tipo Request de Express para incluir el usuario autenticado
declare global {
  namespace Express {
    interface Request {
      usuario?: PayloadJWT;
    }
  }
}

export function autenticar(req: Request, res: Response, next: NextFunction): void {
  const encabezado = req.headers['authorization'];

  if (encabezado === undefined || !encabezado.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Token requerido' });
    return;
  }

  const token = encabezado.slice(7);
  const secreto = process.env['JWT_SECRET'];

  if (secreto === undefined) {
    res.status(500).json({ error: 'Configuración interna inválida' });
    return;
  }

  try {
    const payload = jwt.verify(token, secreto) as PayloadJWT;
    req.usuario = payload;
    next();
  } catch {
    res.status(401).json({ error: 'Token inválido o expirado' });
  }
}
