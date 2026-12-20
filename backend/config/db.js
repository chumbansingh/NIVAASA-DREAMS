
const path = require('node:path');
const { Pool } = require('pg');

require('dotenv').config({
  path: path.resolve(__dirname, '../.env'),
  quiet: true,
});

function required(name) {
  const value = process.env[name];

  if (typeof value !== 'string' || !value.trim()) {
    throw new Error(`Missing environment variable: ${name}`);
  }

  return value;
}

const port = Number(process.env.DB_PORT ?? '5432');

if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error('DB_PORT must be a valid TCP port');
}

const sslMode = process.env.DB_SSL ?? 'false';

if (!['true', 'false'].includes(sslMode)) {
  throw new Error('DB_SSL must be true or false');
}

const pool = new Pool({
  host: required('DB_HOST').trim(),
  port,
  user: required('DB_USER').trim(),
  password: required('DB_PASSWORD'),
  database: required('DB_NAME').trim(),
  ssl: sslMode === 'true'
    ? { rejectUnauthorized: true }
    : false,
  max: 10,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 5000,
  statement_timeout: 10000,
  application_name: 'nivaasa-api',
});

pool.on('error', (error) => {
  console.error(
    'Unexpected PostgreSQL pool error:',
    error.code || error.message
  );
});

module.exports = pool;
