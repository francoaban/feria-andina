# AGENTS.md — Feria Andina · Cardón Software

## Reglas del agente

1. **TypeScript estricto: no usar `any`.**
2. **Nombres del dominio en español** (productos, pedidos, cooperativa, lineas_pedido…).
3. **Commits con Conventional Commits** (`feat:`, `fix:`, `test:`, `docs:`).
4. **No agregar dependencias nuevas sin avisar.**
5. **No leer ni modificar archivos `.env`.**
6. **Todo endpoint y toda query deben filtrar por `cooperativa_id` del JWT** ← agregado tras RF2.

## Stack

- Node.js ≥ 22.12 · TypeScript 5 strict · ESModules (`"type": "module"`)
- Express 4 · pg (postgres) · jsonwebtoken
- Vitest 2 para tests
- Variables de entorno: `PGHOST`, `PGPORT`, `PGDATABASE`, `PGUSER`, `PGPASSWORD`, `JWT_SECRET`

## JWT Payload

```ts
type PayloadJWT = {
  id: number;
  rol: 'cooperativa' | 'comprador';
  cooperativa_id: number;
};
```

## Convenciones SQL

- Consultas parametrizadas siempre (`$1`, `$2`, …)
- Sin concatenación de strings en SQL
- Patrón NULL-safe para filtros opcionales: `($2::date IS NULL OR campo >= $2)`
- Borrado lógico: columna `activo boolean`

## Máquina de estados de pedidos

`recibido` → `preparado` → `entregado` (solo avance, nunca retroceso)

## Códigos HTTP

- 409 para stock insuficiente (no 422)
- 403 para recurso de otra cooperativa (no 404 — evita enumerar ids)

## GitHub Actions

- Checks requeridos para merge: `test (api)` y `test (web)`
- `tsc --noEmit` como paso de lint
