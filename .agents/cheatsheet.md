# Cheatsheet — Feria Andina · Cardón Software

## Comandos del día a día

```bash
npm run lint        # tsc --noEmit — debe pasar antes de cada commit
npm test            # vitest run — 27 tests, ~600ms
npm run dev         # servidor en desarrollo

# Base de datos local
docker run -d --name feria-andina-db \
  -e POSTGRES_DB=feria_andina -e POSTGRES_USER=postgres \
  -e POSTGRES_PASSWORD=postgres -p 5432:5432 postgres:16
psql -h localhost -U postgres -d feria_andina -f db/schema.sql

# Token JWT de prueba (cooperativa_id=1, válido 24h)
node db/generar-token.mjs
```

---

## Reglas del AGENTS.md (resumen)

| Regla | Qué significa en la práctica |
|---|---|
| Sin `any` | Usar `unknown` + type guards, o tipos explícitos |
| Nombres en español | `pedido`, `producto`, `cooperativa` — no `order`, `item` |
| Conventional Commits | `feat:`, `fix:`, `test:`, `docs:`, `ci:` |
| Sin dependencias nuevas | Consultar antes de hacer `npm install` |
| Sin tocar `.env` | Solo leer variables con `process.env.X` |
| `cooperativa_id` del JWT | Nunca de query params ni body |

---

## Prompts que funcionaron en este proyecto

### Implementar un endpoint nuevo
```
Implementá [MÉTODO] /[ruta] siguiendo AGENTS.md y openapi.yaml.
Sin any, sin dependencias nuevas, consultas parametrizadas.
Primero el plan (archivos y decisiones), después el código.
```

### Agregar tests de un servicio
```
Escribí tests Vitest para [Servicio]. Cubrir: happy path,
404 (no encontrado), 403 (otra cooperativa), 400 (input inválido).
Mocks de repositorio con vi.fn(), sin base de datos.
```

### Debuggear un error de TypeScript
```
Tengo este error de TypeScript: [pegar error completo].
Archivo: [nombre]. Reglas: exactOptionalPropertyTypes, noImplicitAny.
Explicá la causa y mostrá el fix mínimo.
```

### Escribir una query SQL
```
Query SQL para [descripción]. Parámetros con $1,$2,...
Filtrar por cooperativa_id = $N. Sin concatenar strings.
Incluir patrón NULL-safe para filtros opcionales de fecha.
```

---

## Errores típicos de la IA en este proyecto

| Error | Causa | Fix |
|---|---|---|
| `Type 'string \| undefined' is not assignable` | Spread con campo opcional | Usar `if (x !== undefined) obj.x = x` |
| `Property 'usuario' does not exist on type 'Request'` | Falta la declaración global en `autenticar.ts` | Importar desde `'../middleware/autenticar.js'` |
| `actions/checkout@v4` deprecation warning | IA usa versiones viejas | Reemplazar por `@v5` |
| IA propone instalar `zod` / `date-fns` | No conoce la regla de dependencias | Recordarle AGENTS.md regla 4 |
| `cooperativa_id` tomado de `req.query` | IA no siempre respeta el multi-tenant | Verificar siempre que venga de `req.usuario` |

---

## Códigos HTTP del dominio

| Situación | Código |
|---|---|
| Stock insuficiente | **409** (no 422) |
| Recurso de otra cooperativa | **403** (no 404 — evita enumerar IDs) |
| Recurso no encontrado | 404 |
| Validación de input | 400 |
| Sin token / token inválido | 401 |

---

## Estructura de archivos

```
src/
├── [recurso]/
│   ├── [recurso].repositorio.ts   # queries SQL, sin lógica de negocio
│   ├── [recurso].servicio.ts      # reglas de negocio, mapeo de errores
│   ├── [recurso].controlador.ts   # parsing HTTP, validación de body
│   ├── [recurso].router.ts        # montaje de rutas + middleware autenticar
│   └── [recurso].servicio.test.ts # tests con mocks
├── middleware/autenticar.ts       # verifica JWT, adjunta req.usuario
├── tipos.ts                       # tipos compartidos del dominio
├── db.ts                          # Pool de pg
└── app.ts                         # Express sin listen (testeable)
```

---

## Skills disponibles

| Skill | Cuándo usarla |
|---|---|
| `.agents/skills/endpoint-crud.md` | Implementar un recurso nuevo de punta a punta |
| `.agents/skills/sql-seguro.md` | Escribir queries con multi-tenant y transacciones |
| `.agents/skills/tests-vitest.md` | Generar tests de servicios y controladores |
