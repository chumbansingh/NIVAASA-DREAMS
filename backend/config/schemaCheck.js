// Read-only prerequisite check. This checks key objects, not full schema drift.
export async function checkSchema(db) {
  const { rows } = await db.query(`SELECT
    to_regclass('public.users') IS NOT NULL AND to_regclass('public.services') IS NOT NULL AND to_regclass('public.projects') IS NOT NULL AND to_regclass('public.consultations') IS NOT NULL AND to_regclass('public.appointments') IS NOT NULL AND to_regclass('public.messages') IS NOT NULL AS base_schema,
    to_regclass('public.engineer_profiles') IS NOT NULL AS migration_001,
    to_regclass('public.appointment_assignments') IS NOT NULL AS migration_002,
    to_regclass('public.activity_logs') IS NOT NULL AND to_regclass('public.notifications') IS NOT NULL AND (SELECT count(*) = 8 FROM pg_trigger WHERE NOT tgisinternal AND tgenabled IN ('O','A') AND (tgrelid,tgname) IN ((to_regclass('public.users'),'audit_users'),(to_regclass('public.engineer_profiles'),'audit_engineer_profiles'),(to_regclass('public.services'),'audit_services'),(to_regclass('public.projects'),'audit_projects'),(to_regclass('public.consultations'),'audit_consultations'),(to_regclass('public.appointments'),'audit_appointments'),(to_regclass('public.appointment_assignments'),'audit_assignments'),(to_regclass('public.messages'),'audit_messages'))) AS migration_003,
    (SELECT count(*)=3 FROM information_schema.columns WHERE table_schema='public' AND table_name='users'
      AND column_name IN ('credential_version','password_change_required','temporary_password_expires_at'))
    AND EXISTS(SELECT 1 FROM pg_trigger WHERE tgrelid=to_regclass('public.users') AND tgname='users_rotate_credential_version' AND tgenabled IN ('O','A')) AS migration_004,
    (SELECT count(*)=4 FROM information_schema.columns WHERE table_schema='public' AND table_name='users' AND column_name IN ('gender','bio','location','profile_photo')) AS migration_005`);
  const missing = Object.entries(rows[0]).filter(([, ok]) => !ok).map(([name]) => name);
  if (missing.length) throw Object.assign(new Error(`Missing database prerequisites: ${missing.join(', ')}. Check the base schema and migrations 001–005.`), { code: 'SCHEMA_PREREQUISITES_MISSING' });
}
