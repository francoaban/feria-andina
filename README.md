# Feria Andina API

MVP desarrollado por **Cardón Software** para la cooperativa **Manos de la Quebrada** (cliente: Rosa Vilte).

## Requisitos

- Node.js ≥ 22.12
- PostgreSQL

## Variables de entorno

```env
PGHOST=localhost
PGPORT=5432
PGDATABASE=feria_andina
PGUSER=postgres
PGPASSWORD=tu_password
JWT_SECRET=tu_secreto_jwt
```

## Instalación

```bash
npm install
```

## Desarrollo

```bash
npm run dev
```

## Tests

```bash
npm test
```

## Lint

```bash
npm run lint
```

## Endpoints implementados

| Método | Ruta | RF | Descripción |
|--------|------|----|-------------|
| PATCH | `/pedidos/:id/estado` | RF4 | Avanzar estado del pedido |
| GET | `/ventas` | RF5 | Panel de ventas por producto y mes |

## Reglas del proyecto

Ver [AGENTS.md](./AGENTS.md) para las convenciones del equipo.
