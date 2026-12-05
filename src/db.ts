// db.ts — pool de conexión PostgreSQL

import pg from 'pg';

const { Pool } = pg;

export const pool = new Pool({
  host: process.env['PGHOST'],
  port: process.env['PGPORT'] !== undefined ? parseInt(process.env['PGPORT'], 10) : 5432,
  database: process.env['PGDATABASE'],
  user: process.env['PGUSER'],
  password: process.env['PGPASSWORD'],
});
