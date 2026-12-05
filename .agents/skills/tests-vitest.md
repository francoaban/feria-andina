# Skill: Tests de reglas de negocio con Vitest

**Nombre:** tests-vitest  
**Descripción:** Genera tests unitarios con mocks de repositorio para servicios y controladores, cubriendo happy path, casos borde y errores de autorización.  
**Uso real en el proyecto:** `pedidos.servicio.test.ts`, `productos.servicio.test.ts`, `ventas.controlador.test.ts`

## Prompt base

```
Escribí los tests de [Servicio/Controlador] con Vitest.

Casos obligatorios a cubrir:
- Happy path
- Recurso no encontrado → 404
- Recurso de otra cooperativa → 403
- Validaciones de input inválido → 400
- [Específico del dominio: stock insuficiente → 409, transición inválida → 400]

Usar mocks de repositorio con vi.fn(), sin base de datos real.
Sin any — tipos explícitos en todos los mocks.
```

## Estructura base de un test de servicio

```typescript
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { MiServicio } from './mi.servicio.js';
import type { MiRepositorio } from './mi.repositorio.js';

function crearRepoMock(): MiRepositorio {
  return {
    buscarPorId: vi.fn(),
    crear: vi.fn(),
  } as unknown as MiRepositorio;
}

describe('MiServicio', () => {
  let repositorio: MiRepositorio;
  let servicio: MiServicio;

  beforeEach(() => {
    repositorio = crearRepoMock();
    servicio = new MiServicio(repositorio);
  });

  it('devuelve 404 si no existe', async () => {
    vi.mocked(repositorio.buscarPorId).mockResolvedValue(null);
    const resultado = await servicio.obtener(99, 1);
    expect(resultado.ok).toBe(false);
    expect(resultado.codigo).toBe(404);
  });
});
```

## Patrón para Request mock en tests de controlador

```typescript
// ✅ Correcto con exactOptionalPropertyTypes
function crearReq(overrides: Partial<Request> = {}): Request {
  return {
    usuario: { id: 1, rol: 'cooperativa', cooperativa_id: 1 } satisfies PayloadJWT,
    query: {},
    ...overrides,
  } as unknown as Request;
}

// Para simular token ausente: construir sin la propiedad usuario
const req = { query: {} } as unknown as Request;
```
