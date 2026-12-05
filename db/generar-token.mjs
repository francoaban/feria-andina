#!/usr/bin/env node
// db/generar-token.mjs — genera un JWT de prueba para desarrollo
// Uso: node db/generar-token.mjs
// Requiere: JWT_SECRET en el entorno (o usa el valor por defecto del .env.example)

import { createHmac } from 'node:crypto';

const secreto = process.env.JWT_SECRET ?? 'cambiar_por_secreto_seguro_en_produccion';

// Header y payload del JWT
const header = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url');
const payload = Buffer.from(
  JSON.stringify({
    id: 1,
    rol: 'cooperativa',
    cooperativa_id: 1,
    // expira en 24 horas
    exp: Math.floor(Date.now() / 1000) + 86400,
  }),
).toString('base64url');

const firma = createHmac('sha256', secreto)
  .update(`${header}.${payload}`)
  .digest('base64url');

const token = `${header}.${payload}.${firma}`;

console.log('\n🔑 JWT de prueba (cooperativa_id: 1, rol: cooperativa):\n');
console.log(token);
console.log('\n📋 Header para curl / Postman / Insomnia:');
console.log(`Authorization: Bearer ${token}`);
console.log('\n⚠️  Solo para desarrollo local. No usar en producción.\n');
