import pool from '../../config/db.js';

// A consultation owns every associated appointment. Internal notes are admin-only.
export async function listAppointments({ ownerId, admin, status, consultation_id, from, to, limit, offset, engineerId = null, engineer_id, assignment_status }) {
  const { rows } = await pool.query(
    `WITH filtered AS (
       SELECT a.id, a.consultation_id, c.user_id, c.full_name, c.project_type,
         s.title AS service_title, a.starts_at, a.ends_at, a.status,
         CASE WHEN $2::boolean THEN a.notes ELSE NULL END AS notes,
         a.created_at, a.updated_at, a.engineer_id, e.full_name AS engineer_name,
         a.assignment_status, h.id AS assignment_id
       FROM appointments a JOIN consultations c ON c.id = a.consultation_id
       LEFT JOIN services s ON s.id = c.service_id
       LEFT JOIN users e ON e.id = a.engineer_id
       LEFT JOIN LATERAL (SELECT id FROM appointment_assignments WHERE appointment_id = a.id ORDER BY id DESC LIMIT 1) h ON TRUE
       WHERE ($1::integer IS NULL OR c.user_id = $1)
         AND ($3::text IS NULL OR a.status = $3)
         AND ($9::integer IS NULL OR a.engineer_id = $9)
         AND ($10::integer IS NULL OR a.engineer_id = $10)
         AND ($11::text IS NULL OR a.assignment_status = $11)
         AND ($4::integer IS NULL OR a.consultation_id = $4)
         AND ($5::date IS NULL OR a.starts_at >= ($5::date::timestamp AT TIME ZONE 'Asia/Kathmandu'))
         AND ($6::date IS NULL OR a.starts_at < (($6::date + 1)::timestamp AT TIME ZONE 'Asia/Kathmandu'))
     ), page_rows AS (
       SELECT * FROM filtered ORDER BY starts_at ASC, id ASC LIMIT $7 OFFSET $8
     )
     SELECT (SELECT COUNT(*)::integer FROM filtered) AS total,
       COALESCE((SELECT JSONB_AGG(page_rows ORDER BY starts_at ASC, id ASC) FROM page_rows), '[]'::jsonb) AS appointments`,
    [ownerId, admin, status ?? null, consultation_id ?? null, from ?? null, to ?? null, limit, offset, engineerId, engineer_id ?? null, assignment_status ?? null],
  );
  return rows[0];
}

export async function findAppointment(id, ownerId, admin, db = pool, engineerId = null) {
  const { rows } = await db.query(
    `SELECT a.id, a.consultation_id, c.user_id, c.full_name, c.project_type,
       s.title AS service_title, a.starts_at, a.ends_at, a.status,
       CASE WHEN $3::boolean THEN a.notes ELSE NULL END AS notes,
       a.created_at, a.updated_at, a.engineer_id, e.full_name AS engineer_name,
       a.assignment_status, h.id AS assignment_id,
       CASE WHEN $4::integer IS NOT NULL AND a.assignment_status = 'accepted' AND a.status = 'confirmed' THEN c.email END AS client_email,
       CASE WHEN $4::integer IS NOT NULL AND a.assignment_status = 'accepted' AND a.status = 'confirmed' THEN c.phone END AS client_phone,
       CASE WHEN $4::integer IS NOT NULL AND a.status IN ('scheduled','confirmed') THEN c.location END AS project_location,
       CASE WHEN $4::integer IS NOT NULL AND a.status IN ('scheduled','confirmed') THEN c.message END AS project_message
     FROM appointments a JOIN consultations c ON c.id = a.consultation_id
     LEFT JOIN services s ON s.id = c.service_id
     LEFT JOIN users e ON e.id = a.engineer_id
     LEFT JOIN LATERAL (SELECT id FROM appointment_assignments WHERE appointment_id = a.id ORDER BY id DESC LIMIT 1) h ON TRUE
     WHERE a.id = $1 AND ($2::integer IS NULL OR c.user_id = $2)
       AND ($4::integer IS NULL OR a.engineer_id = $4)`,
    [id, ownerId, admin, engineerId],
  );
  return rows[0] ?? null;
}

export async function findAppointmentConsultationId(id, db) {
  const { rows } = await db.query('SELECT consultation_id FROM appointments WHERE id = $1', [id]);
  return rows[0]?.consultation_id ?? null;
}

export async function lockAppointment(id, db) {
  const { rows } = await db.query(
    `SELECT id, consultation_id, starts_at, ends_at, status, notes, engineer_id, assignment_status
     FROM appointments WHERE id = $1 FOR UPDATE`, [id],
  );
  return rows[0] ?? null;
}

export async function insertAppointment(input, db) {
  const { rows } = await db.query(
    `INSERT INTO appointments (consultation_id, starts_at, ends_at, notes, engineer_id, assignment_status)
     VALUES ($1, $2, $3, $4, $5, $6) RETURNING id`,
    [input.consultation_id, input.starts_at, input.ends_at, input.notes ?? null, input.engineer_id ?? null, input.engineer_id ? 'pending' : 'unassigned'],
  );
  return findAppointment(rows[0].id, null, true, db);
}

export async function updateAppointment(id, input, db) {
  await db.query(
    `UPDATE appointments SET starts_at = $2, ends_at = $3, status = $4, notes = $5, engineer_id = $6, assignment_status = $7 WHERE id = $1`,
    [id, input.starts_at, input.ends_at, input.status, input.notes, input.engineer_id, input.assignment_status],
  );
  return findAppointment(id, null, true, db);
}

// Assignment mutations share the parent consultation and appointment row locks.
export async function lockEngineer(id, db) {
  const { rows } = await db.query(
    `SELECT u.id FROM users u JOIN engineer_profiles p ON p.user_id = u.id
     WHERE u.id = $1 AND u.role = 'engineer' AND u.is_active FOR SHARE OF u`, [id]);
  return rows[0] ?? null;
}

export async function openAssignment(appointment, engineerId, actorId, db) {
  await db.query(
    `INSERT INTO appointment_assignments (appointment_id, engineer_id, assigned_by, starts_at, ends_at)
     VALUES ($1,$2,$3,$4,$5)`, [appointment.id, engineerId, actorId, appointment.starts_at, appointment.ends_at]);
}

export async function currentAssignment(id, db) {
  const { rows } = await db.query(
    `SELECT id, engineer_id, decision FROM appointment_assignments
     WHERE appointment_id = $1 AND ended_at IS NULL FOR UPDATE`, [id]);
  return rows[0] ?? null;
}

export async function closeAssignment(id, db) {
  await db.query('UPDATE appointment_assignments SET ended_at = NOW() WHERE appointment_id = $1 AND ended_at IS NULL', [id]);
}

export async function decideAssignment(id, decision, actorId, reason, db) {
  await db.query(
    `UPDATE appointment_assignments SET decision = $2::varchar(20), decision_by = $3, decided_at = NOW(),
       rejection_reason = $4, ended_at = CASE WHEN $2::varchar(20) = 'rejected' THEN NOW() ELSE NULL END
     WHERE id = $1`, [id, decision, actorId, reason ?? null]);
}

export async function listAssignments({ appointmentId = null, engineerId = null, page, limit, decision }, db = pool) {
  const { rows } = await db.query(
    `WITH filtered AS (
       SELECT id, appointment_id, engineer_id, assigned_by, starts_at, ends_at, decision,
         decision_by, decided_at, rejection_reason, assigned_at, ended_at
       FROM appointment_assignments WHERE ($1::integer IS NULL OR appointment_id = $1)
         AND ($2::integer IS NULL OR engineer_id = $2)
         AND ($3::text IS NULL OR decision = $3)
     ), page_rows AS (SELECT * FROM filtered ORDER BY id DESC LIMIT $4 OFFSET $5)
     SELECT (SELECT COUNT(*)::integer FROM filtered) AS total,
       COALESCE((SELECT JSONB_AGG(page_rows ORDER BY id DESC) FROM page_rows), '[]'::jsonb) AS assignments`,
    [appointmentId, engineerId, decision ?? null, limit, (page - 1) * limit]);
  return rows[0];
}
