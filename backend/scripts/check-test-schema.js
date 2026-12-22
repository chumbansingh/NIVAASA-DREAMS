// Read-only migration preflight. Never run the integration suite on a production database.
if (process.env.DB_NAME !== 'nivaasa_dreams_test') throw new Error('Set DB_NAME=nivaasa_dreams_test explicitly');
process.env.NODE_ENV='test';
const { env } = await import('../config/env.js');
if (!['localhost','127.0.0.1','::1'].includes(env.DB_HOST)) throw new Error('Local test database required');
const { default: pool } = await import('../config/db.js');
try {
  const {rows} = await pool.query(`SELECT
    to_regclass('public.engineer_profiles') IS NOT NULL AS migration_001,
    to_regclass('public.appointment_assignments') IS NOT NULL AS migration_002,
    to_regclass('public.activity_logs') IS NOT NULL AND to_regclass('public.notifications') IS NOT NULL AS migration_003,
    (SELECT count(*)=3 FROM information_schema.columns WHERE table_schema='public' AND table_name='users'
      AND column_name IN ('credential_version','password_change_required','temporary_password_expires_at'))
    AND EXISTS(SELECT 1 FROM pg_trigger WHERE tgrelid=to_regclass('public.users') AND tgname='users_rotate_credential_version' AND tgenabled IN ('O','A')) AS migration_004`);
  const missing=Object.entries(rows[0]).filter(([,ok])=>!ok).map(([name])=>name);
  if(missing.length) throw new Error(`Test database is missing ${missing.join(', ')}. Apply the corresponding database/migrations SQL files to nivaasa_dreams_test before running tests.`);
  console.log('Test database migration preflight passed (001–004).');
} finally { await pool.end(); }
