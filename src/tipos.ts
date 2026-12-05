// tipos.ts — tipos compartidos del dominio

export type PayloadJWT = {
  id: number;
  rol: 'cooperativa' | 'comprador';
  cooperativa_id: number;
};

export type EstadoPedido = 'recibido' | 'preparado' | 'entregado';

/** Transiciones válidas de la máquina de estados */
export const TRANSICIONES_VALIDAS: Record<EstadoPedido, EstadoPedido | null> = {
  recibido: 'preparado',
  preparado: 'entregado',
  entregado: null,
};

export type Producto = {
  id: number;
  cooperativa_id: number;
  nombre: string;
  precio: number;
  stock: number;
  activo: boolean;
};

export type LineaPedido = {
  producto_id: number;
  cantidad: number;
  precio_unitario: number;
};

export type Pedido = {
  id: number;
  cooperativa_id: number;
  estado: EstadoPedido;
  creado_en: Date;
  lineas?: LineaPedido[];
};

export type VentaItem = {
  producto_id: number;
  nombre: string;
  mes: Date;
  total_unidades: number;
  total_importe: number;
};
