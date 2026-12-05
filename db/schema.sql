-- schema.sql — DDL completo para Feria Andina MVP
-- Cooperativa: Manos de la Quebrada
-- Ejecutar: psql -U postgres -d feria_andina -f db/schema.sql

-- ============================================================
-- EXTENSIONES
-- ============================================================
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- ============================================================
-- TIPOS
-- ============================================================
DO $$ BEGIN
  CREATE TYPE estado_pedido AS ENUM ('recibido', 'preparado', 'entregado');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE TYPE rol_usuario AS ENUM ('cooperativa', 'comprador');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- ============================================================
-- COOPERATIVAS
-- ============================================================
CREATE TABLE IF NOT EXISTS cooperativas (
  id          SERIAL      PRIMARY KEY,
  nombre      TEXT        NOT NULL,
  activo      BOOLEAN     NOT NULL DEFAULT true,
  creado_en   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================
-- USUARIOS
-- ============================================================
CREATE TABLE IF NOT EXISTS usuarios (
  id              SERIAL        PRIMARY KEY,
  cooperativa_id  INTEGER       NOT NULL REFERENCES cooperativas(id),
  nombre          TEXT          NOT NULL,
  email           TEXT          NOT NULL UNIQUE,
  password_hash   TEXT          NOT NULL,
  rol             rol_usuario   NOT NULL DEFAULT 'cooperativa',
  activo          BOOLEAN       NOT NULL DEFAULT true,
  creado_en       TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_usuarios_cooperativa ON usuarios(cooperativa_id);

-- ============================================================
-- PRODUCTOS
-- ============================================================
CREATE TABLE IF NOT EXISTS productos (
  id              SERIAL      PRIMARY KEY,
  cooperativa_id  INTEGER     NOT NULL REFERENCES cooperativas(id),
  nombre          TEXT        NOT NULL,
  precio          NUMERIC(10,2) NOT NULL CHECK (precio >= 0),
  stock           INTEGER     NOT NULL DEFAULT 0 CHECK (stock >= 0),
  activo          BOOLEAN     NOT NULL DEFAULT true,
  creado_en       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  actualizado_en  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_productos_cooperativa ON productos(cooperativa_id);

-- ============================================================
-- PEDIDOS
-- ============================================================
CREATE TABLE IF NOT EXISTS pedidos (
  id              SERIAL        PRIMARY KEY,
  cooperativa_id  INTEGER       NOT NULL REFERENCES cooperativas(id),
  estado          estado_pedido NOT NULL DEFAULT 'recibido',
  creado_en       TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
  actualizado_en  TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_pedidos_cooperativa ON pedidos(cooperativa_id);
CREATE INDEX IF NOT EXISTS idx_pedidos_estado      ON pedidos(estado);
CREATE INDEX IF NOT EXISTS idx_pedidos_creado_en   ON pedidos(creado_en);

-- ============================================================
-- LÍNEAS DE PEDIDO
-- ============================================================
CREATE TABLE IF NOT EXISTS lineas_pedido (
  id               SERIAL        PRIMARY KEY,
  pedido_id        INTEGER       NOT NULL REFERENCES pedidos(id),
  producto_id      INTEGER       NOT NULL REFERENCES productos(id),
  cantidad         INTEGER       NOT NULL CHECK (cantidad > 0),
  precio_unitario  NUMERIC(10,2) NOT NULL CHECK (precio_unitario >= 0)
);

CREATE INDEX IF NOT EXISTS idx_lineas_pedido_pedido   ON lineas_pedido(pedido_id);
CREATE INDEX IF NOT EXISTS idx_lineas_pedido_producto ON lineas_pedido(producto_id);

-- ============================================================
-- DATOS DE PRUEBA (solo para desarrollo)
-- ============================================================
INSERT INTO cooperativas (nombre) VALUES ('Manos de la Quebrada')
  ON CONFLICT DO NOTHING;

-- Usuario de prueba: password = "local123"
INSERT INTO usuarios (cooperativa_id, nombre, email, password_hash, rol)
VALUES (
  1,
  'Rosa Vilte',
  'rosa@manosdelaquebrada.coop',
  crypt('local123', gen_salt('bf')),
  'cooperativa'
) ON CONFLICT (email) DO NOTHING;

INSERT INTO productos (cooperativa_id, nombre, precio, stock) VALUES
  (1, 'Aguayo tejido a mano',    2500.00, 20),
  (1, 'Chal de lana natural',    1800.00, 15),
  (1, 'Bolso de hilo',           1200.00, 30),
  (1, 'Faja bordada',            3200.00,  8),
  (1, 'Mantel de mesa grande',   4500.00,  5)
ON CONFLICT DO NOTHING;
