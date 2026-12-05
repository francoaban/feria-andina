# Skill: Implementar endpoint CRUD con aislamiento multi-tenant

**Nombre:** endpoint-crud  
**Descripción:** Genera repositorio + servicio + controlador + router para un recurso nuevo, con filtro por `cooperativa_id` del JWT, baja lógica y validaciones de negocio.  
**Uso real en el proyecto:** RF1 y RF2 (productos), RF3 y RF4 (pedidos)

## Prompt base

```
Implementá el endpoint [MÉTODO] /[recurso] siguiendo AGENTS.md y openapi.yaml.

Reglas obligatorias:
- TypeScript estricto, sin any
- Filtrar por cooperativa_id del JWT en toda query SQL
- HTTP 403 (no 404) para recursos de otra cooperativa
- Consultas parametrizadas, sin concatenación de strings
- Si hay campos opcionales: usar if (campo !== undefined) obj.campo = campo (no spread con | undefined)

Archivos a crear:
- src/[recurso]/[recurso].repositorio.ts
- src/[recurso]/[recurso].servicio.ts
- src/[recurso]/[recurso].controlador.ts
- src/[recurso]/[recurso].router.ts
- src/[recurso]/[recurso].servicio.test.ts

Primero mostrame el plan (archivos y decisiones), después el código.
```

## Patrón de tipos opcionales (crítico)

❌ **Incorrecto** — falla con `exactOptionalPropertyTypes`:
```typescript
const campos = {
  nombre: typeof body.nombre === 'string' ? body.nombre : undefined,
};
```

✅ **Correcto:**
```typescript
const campos: CamposActualizar = {};
if (typeof body.nombre === 'string') campos.nombre = body.nombre;
if (typeof body.precio === 'number') campos.precio = body.precio;
```

## Verificación post-generación

```bash
npm run lint   # debe pasar sin errores
npm test       # todos los tests en verde
```
