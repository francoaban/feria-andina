# Skill: SQL seguro y multi-tenant

**Nombre:** sql-seguro  
**Descripción:** Patrones de SQL parametrizado, aislamiento por cooperativa, filtros opcionales NULL-safe y transacciones con pg.  
**Uso real en el proyecto:** Todos los repositorios (RF1–RF5)

## Prompt base

```
Escribí la query SQL para [descripción].

Reglas:
- Parámetros siempre con $1, $2, ... — nunca concatenar strings
- Filtrar por cooperativa_id = $N en el WHERE
- Filtros opcionales con patrón NULL-safe: ($N::date IS NULL OR campo >= $N)
- Si hay riesgo de concurrencia: SELECT FOR UPDATE dentro de BEGIN/COMMIT
```

## Patrones listos para usar

### Filtro NULL-safe para fechas
```sql
AND ($2::date IS NULL OR pe.creado_en >= $2)
AND ($3::date IS NULL OR pe.creado_en < $3::date + INTERVAL '1 day')
```

### SET dinámico sin concatenación
```typescript
const setClauses: string[] = [];
const valores: unknown[] = [cooperativa_id, id];

if (campos.nombre !== undefined) {
  setClauses.push(`nombre = $${valores.length + 1}`);
  valores.push(campos.nombre);
}
// ...
const sql = `UPDATE productos SET ${setClauses.join(', ')} WHERE id = $2 AND cooperativa_id = $1`;
```

### Transacción con rollback automático
```typescript
const client = await this.db.connect();
try {
  await client.query('BEGIN');
  // ... queries
  await client.query('COMMIT');
  return resultado;
} catch (err) {
  await client.query('ROLLBACK');
  throw err;
} finally {
  client.release();
}
```

### SELECT FOR UPDATE (stock concurrente)
```sql
SELECT id, stock FROM productos
WHERE id = ANY($1) AND cooperativa_id = $2
FOR UPDATE
```

## Errores HTTP del dominio

| Situación | HTTP |
|---|---|
| Stock insuficiente | 409 |
| Recurso de otra cooperativa | 403 |
| Recurso no encontrado | 404 |
| Transición de estado inválida | 400 |
