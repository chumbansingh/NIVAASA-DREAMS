import app from './app.js';
import pool from './config/db.js';
import { env } from './config/env.js';
import { listenHost, validateProductionDatabase } from './config/deployment.js';
import { checkSchema } from './config/schemaCheck.js';

let server;
let stopping = false;

async function shutdown(exitCode = 0) {
  if (stopping) return;
  stopping = true;
  const deadline = setTimeout(() => process.exit(1), 10000);
  deadline.unref();
  try {
    if (server?.listening) {
      await new Promise((resolve, reject) => server.close(error => error ? reject(error) : resolve()));
    }
    await pool.end();
    process.exitCode = exitCode;
  } catch (error) {
    console.error('Shutdown failed:', error.code || error.name);
    process.exitCode = 1;
  } finally {
    clearTimeout(deadline);
  }
}

try {
  validateProductionDatabase(env);
  await pool.query('SELECT 1');
  if (env.production) await checkSchema(pool);
  console.log('PostgreSQL connected');
  server = app.listen(env.PORT, listenHost(env.production), () => console.log(`Server running on port ${env.PORT}`));
  server.requestTimeout = 15000;
  server.on('error', error => {
    console.error('Server error:', error.code || error.name);
    void shutdown(1);
  });
  process.once('SIGINT', () => void shutdown());
  process.once('SIGTERM', () => void shutdown());
} catch (error) {
  console.error('Startup failed:', error.code === 'SCHEMA_PREREQUISITES_MISSING' ? error.message : error.code || error.name);
  await shutdown(1);
}
