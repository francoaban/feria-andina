# Feria Andina API

MVP desarrollado por **Cardón Software** para la cooperativa **Manos de la Quebrada** (cliente: Rosa Vilte).

## Stack

- Node.js ≥ 22.12 · TypeScript 5 strict · ESModules
- Express 4 · PostgreSQL (pg) · jsonwebtoken
- Vitest 2 para tests · GitHub Actions para CI

## Requisitos previos

- Node.js ≥ 22.12
- PostgreSQL 16 (o Docker — ver abajo)

## Instalación

```bash
npm install
```

## Configuración

Copiá `.env.example` a `.env` y completá los valores:

```bash
cp .env.example .env
```

Variables requeridas:

| Variable | Descripción | Ejemplo |
|---|---|---|
| `PGHOST` | Host de PostgreSQL | `localhost` |
| `PGPORT` | Puerto de PostgreSQL | `5432` |
| `PGDATABASE` | Nombre de la base | `feria_andina` |
| `PGUSER` | Usuario de PostgreSQL | `postgres` |
| `PGPASSWORD` | Contraseña | `tu_password` |
| `JWT_SECRET` | Secreto para firmar tokens | `cadena-larga-aleatoria` |
| `PORT` | Puerto de la API | `3000` |

## Base de datos local (Docker)

```bash
docker run -d \
  --name feria-andina-db \
  -e POSTGRES_DB=feria_andina \
  -e POSTGRES_USER=postgres \
  -e POSTGRES_PASSWORD=postgres \
  -p 5432:5432 \
  postgres:16

# Crear esquema y datos de prueba
psql -h localhost -U postgres -d feria_andina -f db/schema.sql
```

## Generar un token JWT de prueba

```bash
node db/generar-token.mjs
```

Genera un token para la cooperativa **Manos de la Quebrada** (cooperativa_id = 1) válido por 24 h.

## Comandos

```bash
npm run dev    # servidor con hot-reload (ts-node)
npm run lint   # verificación de tipos (tsc --noEmit)
npm test       # tests unitarios (vitest)
```

## Endpoints

Todos requieren `Authorization: Bearer <token>` excepto `/health`.

| Método | Ruta | RF | Descripción |
|---|---|---|---|
| `GET` | `/health` | — | Health check |
| `GET` | `/productos` | RF1 | Listar productos activos de la cooperativa |
| `POST` | `/productos` | RF1 | Crear producto |
| `PATCH` | `/productos/:id` | RF2 | Actualizar producto o dar de baja lógica (`activo: false`) |
| `POST` | `/pedidos` | RF3 | Crear pedido con validación de stock (HTTP 409 si no alcanza) |
| `PATCH` | `/pedidos/:id/estado` | RF4 | Avanzar estado: `recibido → preparado → entregado` |
| `GET` | `/ventas` | RF5 | Panel de ventas agregado por producto y mes |

Especificación completa: [`openapi.yaml`](./openapi.yaml)

## Tests

```bash
npm test
```

27 tests cubriendo reglas de negocio y casos borde:

| Archivo | Tests | Qué cubre |
|---|---|---|
| `pedidos.servicio.test.ts` | 11 | RF3 (stock, duplicados, cantidad 0) · RF4 (transiciones inválidas, 403, 404) |
| `productos.servicio.test.ts` | 10 | RF1 (validaciones) · RF2 (baja lógica, 403, 404) |
| `ventas.controlador.test.ts` | 6 | RF5 (autenticación, formato de fechas, aislamiento por cooperativa) |

## CI/CD

GitHub Actions corre en cada push a `main` y en cada PR:

1. `tsc --noEmit` — verificación estricta de tipos
2. `vitest run` — todos los tests deben pasar

Los PRs con el check `test (api)` en rojo no se pueden mergear.

## Seguridad

- Cada endpoint filtra por `cooperativa_id` extraído del JWT — sin posibilidad de acceder a datos de otra cooperativa.
- HTTP 403 (no 404) para recursos de otras cooperativas — evita enumeración de IDs.
- `SELECT FOR UPDATE` en la creación de pedidos para evitar condiciones de carrera en el stock.
- Consultas parametrizadas exclusivamente — sin concatenación de strings en SQL.

## Reglas del equipo

Ver [AGENTS.md](./AGENTS.md) — convenciones de código, commits y seguridad.
