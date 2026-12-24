import pool from '../../config/db.js';

export async function withConsultationTransaction(work) {
  const client = await pool.connect();
  let releaseError;
  try {
    await client.query('BEGIN ISOLATION LEVEL READ COMMITTED');
    const result = await work(client);
    await client.query('COMMIT');
    return result;
  } catch (error) {
    try { await client.query('ROLLBACK'); }
    catch (rollbackError) { releaseError = rollbackError; }
    throw error;
  } finally {
    client.release(releaseError);
  }
}

export async function lockActiveUser(id, db) {
  const { rows } = await db.query(
    `SELECT id, email, role, is_active, credential_version, password_change_required,
       COALESCE(temporary_password_expires_at > statement_timestamp(), TRUE) AS credential_valid
     FROM users WHERE id = $1 AND is_active FOR SHARE`, [id],
  );
  return rows[0] ?? null;
}

export async function lockActiveService(id, db) {
  const { rows } = await db.query(
    'SELECT id FROM services WHERE id = $1 AND is_active FOR SHARE', [id],
  );
  return rows[0] ?? null;
}

export async function insertConsultation(userId, input, db) {
  const { full_name, email, phone, service_id, project_type, location,
    budget_range, preferred_date, message } = input;
  const { rows } = await db.query(
    `INSERT INTO consultations (user_id, service_id, full_name, email, phone,
       project_type, location, budget_range, preferred_date, message)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
     RETURNING id, status, created_at`,
    [userId, service_id ?? null, full_name, email, phone ?? null,
      project_type ?? null, location ?? null, budget_range ?? null,
      preferred_date ?? null, message ?? null],
  );
  return rows[0];
}

export async function listConsultations({ ownerId, status, service_id, search, limit, offset }) {
  const { rows } = await pool.query(
    `WITH filtered AS (
       SELECT c.id, c.user_id, c.service_id, s.title AS service_title,
         c.full_name, c.email, c.phone, c.project_type, c.location, c.budget_range,
         c.preferred_date, c.message, c.status, c.created_at, c.updated_at
       FROM consultations c LEFT JOIN services s ON s.id = c.service_id
       WHERE ($1::integer IS NULL OR c.user_id = $1)
         AND ($2::text IS NULL OR c.status = $2)
         AND ($3::integer IS NULL OR c.service_id = $3)
         AND ($4::text IS NULL OR STRPOS(LOWER(c.full_name), LOWER($4)) > 0
           OR STRPOS(LOWER(c.email), LOWER($4)) > 0
           OR STRPOS(LOWER(COALESCE(c.project_type, '')), LOWER($4)) > 0
           OR STRPOS(LOWER(COALESCE(c.location, '')), LOWER($4)) > 0
           OR STRPOS(LOWER(COALESCE(s.title, '')), LOWER($4)) > 0)
     ), page_rows AS (
       SELECT * FROM filtered ORDER BY created_at DESC, id DESC LIMIT $5 OFFSET $6
     )
     SELECT (SELECT COUNT(*)::integer FROM filtered) AS total,
       COALESCE((SELECT JSONB_AGG(page_rows ORDER BY created_at DESC, id DESC)
                 FROM page_rows), '[]'::jsonb) AS consultations`,
    [ownerId, status ?? null, service_id ?? null, search || null, limit, offset],
  );
  return rows[0];
}

export async function findConsultation(id, ownerId, db = pool) {
  const { rows } = await db.query(
    `SELECT c.id, c.user_id, c.service_id, s.title AS service_title,
       c.full_name, c.email, c.phone, c.project_type, c.location, c.budget_range,
       c.preferred_date::text, c.message, c.status, c.created_at, c.updated_at
     FROM consultations c LEFT JOIN services s ON s.id = c.service_id
     WHERE c.id = $1 AND ($2::integer IS NULL OR c.user_id = $2)`, [id, ownerId],
  );
  return rows[0] ?? null;
}

// Appointment writes must acquire this same row lock before changing the calendar.
export async function lockConsultation(id, db) {
  const { rows } = await db.query(
    'SELECT id, status FROM consultations WHERE id = $1 FOR UPDATE', [id],
  );
  return rows[0] ?? null;
}

export async function hasActiveAppointments(id, db) {
  const { rows } = await db.query(
    `SELECT EXISTS (SELECT 1 FROM appointments
       WHERE consultation_id = $1 AND status IN ('scheduled', 'confirmed')) AS active`, [id],
  );
  return rows[0].active;
}

export async function setConsultationStatus(id, status, db) {
  await db.query('UPDATE consultations SET status = $2 WHERE id = $1', [id, status]);
  return findConsultation(id, null, db);
}
