# Base de datos — Feria Andina

## Levantar Postgres con Docker

```bash
docker run -d \
  --name feria-db \
  -e POSTGRES_DB=feria_andina \
  -e POSTGRES_USER=postgres \
  -e POSTGRES_PASSWORD=local123 \
  -p 5432:5432 \
  postgres:16
```

## Crear las tablas

```bash
psql -h localhost -U postgres -d feria_andina -f db/schema.sql
```

## Configurar variables de entorno

```bash
cp .env.example .env
# Editar .env si cambiaste usuario/password en Docker
```

## Generar JWT de prueba

```bash
node db/generar-token.mjs
```

Copiá el token y usalo como `Authorization: Bearer <token>` en Postman, Insomnia o curl.

## Ejemplo con curl

```bash
# Guardar el token
TOKEN=$(node db/generar-token.mjs | grep 'eyJ' | head -1)

# RF4 — Avanzar pedido 1 a "preparado"
curl -X PATCH http://localhost:3000/pedidos/1/estado \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"estado": "preparado"}'

# RF5 — Ver panel de ventas
curl http://localhost:3000/ventas \
  -H "Authorization: Bearer $TOKEN"

# RF5 — Con filtro de fechas
curl "http://localhost:3000/ventas?desde=2024-01-01&hasta=2024-12-31" \
  -H "Authorization: Bearer $TOKEN"
```
