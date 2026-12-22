// Never run the integration suite on a production database.
if (process.env.DB_NAME !== 'nivaasa_dreams_test') throw new Error('Set DB_NAME=nivaasa_dreams_test explicitly');
process.env.NODE_ENV = 'test';
const { env } = await import('../config/env.js');
if (!['localhost','127.0.0.1','::1'].includes(env.DB_HOST)) throw new Error('Local test database required');
const { default: pool } = await import('../config/db.js');
const { checkSchema } = await import('../config/schemaCheck.js');
try {
  await checkSchema(pool);
  console.log('Test database migration preflight passed (001–004).');
} finally { await pool.end(); }
