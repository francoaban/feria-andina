// productos/productos.servicio.test.ts — tests unitarios RF1 y RF2

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { ProductosServicio } from './productos.servicio.js';
import type { ProductosRepositorio } from './productos.repositorio.js';
import type { Producto } from '../tipos.js';

function crearRepositorioMock(): ProductosRepositorio {
  return {
    listar: vi.fn(),
    crear: vi.fn(),
    buscarPorId: vi.fn(),
    actualizar: vi.fn(),
  } as unknown as ProductosRepositorio;
}

const COOPERATIVA_ID = 1;

const productoBase: Producto = {
  id: 1,
  cooperativa_id: COOPERATIVA_ID,
  nombre: 'Aguayo',
  precio: 2500,
  stock: 10,
  activo: true,
};

// ============================================================
// RF1 — crear producto
// ============================================================
describe('ProductosServicio.crear', () => {
  let repositorio: ProductosRepositorio;
  let servicio: ProductosServicio;

  beforeEach(() => {
    repositorio = crearRepositorioMock();
    servicio = new ProductosServicio(repositorio);
  });

  it('devuelve 400 si el nombre está vacío', async () => {
    const resultado = await servicio.crear(COOPERATIVA_ID, { nombre: '   ', precio: 100, stock: 5 });
    expect(resultado.ok).toBe(false);
    if (!resultado.ok) expect(resultado.codigo).toBe(400);
  });

  it('devuelve 400 si el precio es negativo', async () => {
    const resultado = await servicio.crear(COOPERATIVA_ID, { nombre: 'Algo', precio: -1, stock: 5 });
    expect(resultado.ok).toBe(false);
    if (!resultado.ok) expect(resultado.codigo).toBe(400);
  });

  it('devuelve 400 si el stock es negativo', async () => {
    const resultado = await servicio.crear(COOPERATIVA_ID, { nombre: 'Algo', precio: 100, stock: -1 });
    expect(resultado.ok).toBe(false);
    if (!resultado.ok) expect(resultado.codigo).toBe(400);
  });

  it('crea el producto correctamente con datos válidos', async () => {
    vi.mocked(repositorio.crear).mockResolvedValue(productoBase);

    const resultado = await servicio.crear(COOPERATIVA_ID, {
      nombre: '  Aguayo  ',
      precio: 2500,
      stock: 10,
    });

    expect(resultado.ok).toBe(true);
    // Verifica que se pasó el nombre sin espacios al repositorio
    expect(repositorio.crear).toHaveBeenCalledWith(
      expect.objectContaining({ nombre: 'Aguayo' }),
    );
  });
});

// ============================================================
// RF2 — actualizar / baja lógica
// ============================================================
describe('ProductosServicio.actualizar', () => {
  let repositorio: ProductosRepositorio;
  let servicio: ProductosServicio;

  beforeEach(() => {
    repositorio = crearRepositorioMock();
    servicio = new ProductosServicio(repositorio);
  });

  it('devuelve 404 si el producto no existe', async () => {
    vi.mocked(repositorio.buscarPorId).mockResolvedValue(null);
    const resultado = await servicio.actualizar(99, COOPERATIVA_ID, { activo: false });
    expect(resultado.ok).toBe(false);
    if (!resultado.ok) expect(resultado.codigo).toBe(404);
  });

  it('devuelve 403 si el producto pertenece a otra cooperativa', async () => {
    vi.mocked(repositorio.buscarPorId).mockResolvedValue({
      ...productoBase,
      cooperativa_id: 99,
    });
    const resultado = await servicio.actualizar(1, COOPERATIVA_ID, { activo: false });
    expect(resultado.ok).toBe(false);
    if (!resultado.ok) expect(resultado.codigo).toBe(403);
  });

  it('devuelve 400 si no se envía ningún campo', async () => {
    vi.mocked(repositorio.buscarPorId).mockResolvedValue(productoBase);
    const resultado = await servicio.actualizar(1, COOPERATIVA_ID, {});
    expect(resultado.ok).toBe(false);
    if (!resultado.ok) expect(resultado.codigo).toBe(400);
  });

  it('devuelve 400 si el nombre nuevo está vacío', async () => {
    vi.mocked(repositorio.buscarPorId).mockResolvedValue(productoBase);
    const resultado = await servicio.actualizar(1, COOPERATIVA_ID, { nombre: '  ' });
    expect(resultado.ok).toBe(false);
    if (!resultado.ok) expect(resultado.codigo).toBe(400);
  });

  it('realiza baja lógica correctamente (activo: false)', async () => {
    const productoDesactivado = { ...productoBase, activo: false };
    vi.mocked(repositorio.buscarPorId).mockResolvedValue(productoBase);
    vi.mocked(repositorio.actualizar).mockResolvedValue(productoDesactivado);

    const resultado = await servicio.actualizar(1, COOPERATIVA_ID, { activo: false });

    expect(resultado.ok).toBe(true);
    if (resultado.ok) expect(resultado.datos.activo).toBe(false);
  });

  it('actualiza precio y stock correctamente', async () => {
    const productoActualizado = { ...productoBase, precio: 3000, stock: 20 };
    vi.mocked(repositorio.buscarPorId).mockResolvedValue(productoBase);
    vi.mocked(repositorio.actualizar).mockResolvedValue(productoActualizado);

    const resultado = await servicio.actualizar(1, COOPERATIVA_ID, { precio: 3000, stock: 20 });

    expect(resultado.ok).toBe(true);
    if (resultado.ok) {
      expect(resultado.datos.precio).toBe(3000);
      expect(resultado.datos.stock).toBe(20);
    }
  });
});
