import pool from '../../config/db.js';

// A consultation owns every associated appointment. Internal notes are admin-only.
export async function listAppointments({ ownerId, admin, status, consultation_id, from, to, limit, offset }) {
  const { rows } = await pool.query(
    `WITH filtered AS (
       SELECT a.id, a.consultation_id, c.user_id, c.full_name, c.project_type,
         s.title AS service_title, a.starts_at, a.ends_at, a.status,
         CASE WHEN $2::boolean THEN a.notes ELSE NULL END AS notes,
         a.created_at, a.updated_at
       FROM appointments a JOIN consultations c ON c.id = a.consultation_id
       LEFT JOIN services s ON s.id = c.service_id
       WHERE ($1::integer IS NULL OR c.user_id = $1)
         AND ($3::text IS NULL OR a.status = $3)
         AND ($4::integer IS NULL OR a.consultation_id = $4)
         AND ($5::date IS NULL OR a.starts_at >= ($5::date::timestamp AT TIME ZONE 'Asia/Kathmandu'))
         AND ($6::date IS NULL OR a.starts_at < (($6::date + 1)::timestamp AT TIME ZONE 'Asia/Kathmandu'))
     ), page_rows AS (
       SELECT * FROM filtered ORDER BY starts_at ASC, id ASC LIMIT $7 OFFSET $8
     )
     SELECT (SELECT COUNT(*)::integer FROM filtered) AS total,
       COALESCE((SELECT JSONB_AGG(page_rows ORDER BY starts_at ASC, id ASC) FROM page_rows), '[]'::jsonb) AS appointments`,
    [ownerId, admin, status ?? null, consultation_id ?? null, from ?? null, to ?? null, limit, offset],
  );
  return rows[0];
}

export async function findAppointment(id, ownerId, admin, db = pool) {
  const { rows } = await db.query(
    `SELECT a.id, a.consultation_id, c.user_id, c.full_name, c.project_type,
       s.title AS service_title, a.starts_at, a.ends_at, a.status,
       CASE WHEN $3::boolean THEN a.notes ELSE NULL END AS notes,
       a.created_at, a.updated_at
     FROM appointments a JOIN consultations c ON c.id = a.consultation_id
     LEFT JOIN services s ON s.id = c.service_id
     WHERE a.id = $1 AND ($2::integer IS NULL OR c.user_id = $2)`,
    [id, ownerId, admin],
  );
  return rows[0] ?? null;
}

export async function findAppointmentConsultationId(id, db) {
  const { rows } = await db.query('SELECT consultation_id FROM appointments WHERE id = $1', [id]);
  return rows[0]?.consultation_id ?? null;
}

export async function lockAppointment(id, db) {
  const { rows } = await db.query(
    `SELECT id, consultation_id, starts_at, ends_at, status, notes
     FROM appointments WHERE id = $1 FOR UPDATE`, [id],
  );
  return rows[0] ?? null;
}

export async function insertAppointment(input, db) {
  const { rows } = await db.query(
    `INSERT INTO appointments (consultation_id, starts_at, ends_at, notes)
     VALUES ($1, $2, $3, $4) RETURNING id`,
    [input.consultation_id, input.starts_at, input.ends_at, input.notes ?? null],
  );
  return findAppointment(rows[0].id, null, true, db);
}

export async function updateAppointment(id, input, db) {
  await db.query(
    `UPDATE appointments SET starts_at = $2, ends_at = $3, status = $4, notes = $5 WHERE id = $1`,
    [id, input.starts_at, input.ends_at, input.status, input.notes],
  );
  return findAppointment(id, null, true, db);
}