# Bitácora de uso de IA — Feria Andina

**Proyecto:** Feria Andina API · Cardón Software  
**Equipo:** Franco Aban  
**Herramienta:** Claude Sonnet 4.6 (Claude Code)  
**Período:** Diciembre 2026

---

## Metodología

Cada tarea registra:
- **Prompt inicial** — qué se le pidió a la IA
- **Resultado** — qué devolvió
- **Veredicto** — aceptado / modificado / descartado
- **Cómo se verificó** — lint, tests, revisión manual
- **Tiempo estimado** — con IA vs estimación sin IA

---

## Tarea 1 — Scaffold inicial del proyecto

**Fecha:** 2026-12-04

**Prompt:**
> "Creá el scaffold completo del proyecto: package.json, tsconfig.json, estructura de carpetas, app.ts, db.ts, middleware de autenticación JWT."

**Resultado entregado por la IA:**
- `package.json` con ESModules, Node ≥ 22.12, scripts lint/test
- `tsconfig.json` con `strict`, `exactOptionalPropertyTypes`, `noImplicitAny`
- `src/middleware/autenticar.ts` con verificación Bearer JWT y extensión de `Request`
- `src/tipos.ts` con `PayloadJWT`, `EstadoPedido`, `TRANSICIONES_VALIDAS`

**Veredicto:** ✅ Aceptado con una modificación — la IA usó `actions/checkout@v4` en el CI; se cambió a `@v5` para evitar el warning de Node 20 deprecado.

**Cómo se verificó:** `npm run lint` sin errores, `npm test` pasó, CI verde en GitHub Actions.

**Tiempo:** ~20 min con IA · estimado sin IA: 2-3 h (configuración TypeScript strict + ESModules es compleja)

---

## Tarea 2 — Esquema SQL y datos de prueba

**Fecha:** 2026-12-04

**Prompt:**
> "Creá db/schema.sql con las tablas del dominio, enums, índices y seed con la cooperativa Manos de la Quebrada y Rosa Vilte como usuaria."

**Resultado entregado por la IA:**
- Enums `estado_pedido` y `rol_usuario`
- Tablas: `cooperativas`, `usuarios`, `productos`, `pedidos`, `lineas_pedido`
- Índices en `cooperativa_id` y `estado`
- Seed con extensión `pgcrypto` para hashear la contraseña
- `db/generar-token.mjs` usando solo `node:crypto` (sin dependencias extra)

**Veredicto:** ✅ Aceptado. Se revisó que las FK y los CHECK constraints fueran correctos.

**Cómo se verificó:** Schema aplicado manualmente en Postgres local, seed ejecutado sin errores, token generado y validado con el middleware.

**Tiempo:** ~15 min con IA · estimado sin IA: 1-1.5 h

---

## Tarea 3 — RF1 y RF2: CRUD de productos con baja lógica

**Fecha:** 2026-12-04

**Prompt:**
> "Implementá RF1 (GET /productos, POST /productos) y RF2 (PATCH /productos/:id con baja lógica). TypeScript estricto, sin any, filtro por cooperativa_id del JWT, HTTP 403 para otra cooperativa."

**Resultado entregado por la IA:**
- `ProductosRepositorio` con SET dinámico parametrizado (sin concatenación de strings)
- `ProductosServicio` con validaciones de negocio
- `ProductosControlador` con guards de tipo

**Problemas encontrados:**
- Error de `exactOptionalPropertyTypes`: la IA construyó `{ nombre: valor | undefined }` en lugar de usar condicionales explícitos → lint falló
- Fix aplicado: construir el objeto con `if (campo !== undefined) obj.campo = campo`

**Veredicto:** ✅ Aceptado tras corrección del patrón de tipos opcionales.

**Cómo se verificó:** `npm run lint` limpio, 10 tests de servicio verdes cubriendo happy path, 404, 403 y validaciones.

**Tiempo:** ~40 min con IA (incluyendo debug del error de tipos) · estimado sin IA: 3-4 h

---

## Tarea 4 — RF3: Crear pedido con validación de stock concurrente

**Fecha:** 2026-12-04

**Prompt:**
> "Implementá POST /pedidos con validación de stock. Usar SELECT FOR UPDATE para evitar condiciones de carrera. HTTP 409 si el stock no alcanza. Transacción con BEGIN/COMMIT/ROLLBACK."

**Resultado entregado por la IA:**
- Repositorio con transacción completa: lock de filas, validación, insert pedido + líneas, descuento de stock
- Servicio con validaciones: líneas vacías, producto_ids duplicados, cantidad ≤ 0
- Controlador con parsing y validación del body

**Alternativa descartada:** La IA propuso inicialmente usar un middleware de validación genérico con una librería externa (tipo `zod`). Se descartó porque AGENTS.md prohíbe agregar dependencias sin avisar, y la validación manual es suficiente para el MVP.

**Veredicto:** ✅ Aceptado. La lógica de `SELECT FOR UPDATE` dentro de la transacción fue revisada línea por línea.

**Cómo se verificó:** 11 tests de servicio verdes: stock insuficiente → 409, duplicados → 400, cantidad 0 → 400, happy path → 201.

**Tiempo:** ~30 min con IA · estimado sin IA: 4-5 h (transacciones con pg son verbosas)

---

## Tarea 5 — RF4 y RF5: Cambio de estado y panel de ventas

**Fecha:** 2026-12-04

**Prompt:**
> "Implementá PATCH /pedidos/:id/estado (máquina de estados recibido→preparado→entregado) y GET /ventas con agregación por mes y filtros de fecha NULL-safe."

**Resultado entregado por la IA:**
- Máquina de estados en `tipos.ts` con `TRANSICIONES_VALIDAS`
- SQL con `DATE_TRUNC('month', ...)`, `SUM`, filtros `($2::date IS NULL OR campo >= $2)`
- Validación de formato de fecha con regex `/^\d{4}-\d{2}-\d{2}$/`

**Alternativa descartada:** La IA propuso usar `date-fns` para validar las fechas. Descartado — una regex es suficiente para el formato ISO y no suma dependencia.

**Veredicto:** ✅ Aceptado. Se verificó que `cooperativa_id` siempre viene del JWT, nunca de query params.

**Cómo se verificó:** 6 tests de controlador + 11 tests de servicio para RF4. `tsc --noEmit` limpio.

**Tiempo:** ~25 min con IA · estimado sin IA: 2-3 h

---

## Medición de impacto

| Tarea | Tiempo con IA | Estimado sin IA | Ahorro | Retrabajo |
|---|---|---|---|---|
| Scaffold + CI | 20 min | 2.5 h | ~88% | Mínimo (versión de action) |
| Schema SQL + seed | 15 min | 1.5 h | ~83% | Ninguno |
| RF1 + RF2 | 40 min | 3.5 h | ~81% | Medio (bug exactOptionalPropertyTypes) |
| RF3 | 30 min | 4.5 h | ~89% | Ninguno |
| RF4 + RF5 | 25 min | 2.5 h | ~83% | Ninguno (descarte de dependencia) |
| **Total** | **~2.5 h** | **~15 h** | **~83%** | |

---

## Conclusión

La IA redujo el tiempo de desarrollo estimado de ~15 h a ~2.5 h, un ahorro del 83%. El mayor valor estuvo en las partes más verbosas y propensas a error: configuración de TypeScript strict con ESModules, transacciones SQL con pg, y la coherencia entre capas (tipos, repositorio, servicio, controlador).

El único retrabajo significativo fue el patrón `exactOptionalPropertyTypes` en el controlador de productos — la IA generó código válido para TypeScript estándar pero no para la configuración más estricta del proyecto. La solución fue directa una vez identificado el patrón.

**Decisiones descartadas documentadas:**
- `zod` para validación de body — descartado por regla de no agregar dependencias
- `date-fns` para validación de fechas — descartado, regex suficiente para el caso
- `actions/checkout@v4` — reemplazado por `@v5` para evitar deprecación de Node 20
