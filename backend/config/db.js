import pg from 'pg';
import { env } from './env.js';

const pool = new pg.Pool({
  host: env.DB_HOST,
  port: env.DB_PORT,
  user: env.DB_USER,
  password: env.DB_PASSWORD,
  database: env.DB_NAME,
  ssl: env.DB_SSL === 'true' ? { rejectUnauthorized: true } : false,
  max: 10,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 5000,
  statement_timeout: 10000,
  application_name: 'nivaasa-api',
});

pool.on('error', error => {
  console.error('Unexpected PostgreSQL pool error:', error.code || error.name);
});

export default pool;