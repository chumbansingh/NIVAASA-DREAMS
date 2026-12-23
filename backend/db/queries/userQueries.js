import pool from '../../config/db.js';

export async function insertClient({ full_name, email, password_hash, phone }, db = pool) {
  const { rows } = await db.query(
    `INSERT INTO users (full_name, email, password_hash, phone, role)
     VALUES ($1, $2, $3, $4, 'client')
     RETURNING id, full_name, email, phone, role, is_active, created_at`,
    [full_name, email, password_hash, phone ?? null],
  );
  return rows[0];
}

export async function findUserForLogin(email) {
  const { rows } = await pool.query(
    `SELECT id, full_name, email, phone, role, is_active, created_at, password_hash, credential_version, password_change_required,
       COALESCE(temporary_password_expires_at > statement_timestamp(), TRUE) AS credential_valid
     FROM users WHERE email = $1`, [email],
  );
  return rows[0] ?? null;
}

export async function findUserById(id) {
  const { rows } = await pool.query(
    `SELECT id, full_name, email, phone, role, is_active, created_at,
       credential_version, password_change_required,
       COALESCE(temporary_password_expires_at > statement_timestamp(), TRUE) AS credential_valid
     FROM users WHERE id = $1`, [id],
  );
  return rows[0] ?? null;
}

export async function findUserProfile(id, db = pool) {
  const { rows } = await db.query(
    `SELECT id, full_name, email, phone, role, is_active, created_at, updated_at
     FROM users WHERE id = $1`, [id],
  );
  return rows[0] ?? null;
}

export async function updateUserProfile(id, { full_name, phone }, db = pool) {
  const { rows } = await db.query(
    `UPDATE users
     SET full_name = COALESCE($2, full_name),
         phone = CASE WHEN $3::boolean THEN $4::varchar ELSE phone END
     WHERE id = $1 AND is_active = TRUE
     RETURNING id, full_name, email, phone, role, is_active, created_at, updated_at`,
    [id, full_name ?? null, phone !== undefined, phone ?? null],
  );
  return rows[0] ?? null;
}

export async function listUsers({ search, role, status, limit, offset }) {
  const active = status === undefined ? null : status === 'active';
  const { rows } = await pool.query(
    `WITH filtered AS (
       SELECT id, full_name, email, phone, role, is_active, created_at, updated_at
       FROM users
       WHERE ($1::text IS NULL OR STRPOS(LOWER(full_name), LOWER($1)) > 0
           OR STRPOS(LOWER(email), LOWER($1)) > 0)
         AND ($2::text IS NULL OR role = $2)
         AND ($3::boolean IS NULL OR is_active = $3)
     ), page_rows AS (
       SELECT * FROM filtered
       ORDER BY created_at DESC, id DESC
       LIMIT $4 OFFSET $5
     )
     SELECT (SELECT COUNT(*)::integer FROM filtered) AS total,
       COALESCE((SELECT JSON_AGG(page_rows ORDER BY created_at DESC, id DESC)
                 FROM page_rows), '[]'::json) AS users`,
    [search || null, role ?? null, active, limit, offset],
  );
  return rows[0];
}

export async function countActiveAdmins(db) {
  const { rows } = await db.query(
    `SELECT COUNT(*)::integer AS total FROM users
     WHERE role = 'admin' AND is_active = TRUE`,
  );
  return rows[0].total;
}

export async function setUserStatus(id, isActive, db) {
  const { rows } = await db.query(
    `UPDATE users SET is_active = $2::boolean,
       credential_version = credential_version + CASE WHEN is_active AND NOT $2::boolean THEN 1 ELSE 0 END
     WHERE id = $1
     RETURNING id, full_name, email, phone, role, is_active, created_at, updated_at`,
    [id, isActive],
  );
  return rows[0] ?? null;
}

export async function withUserStatusTransaction(work) {
  const client = await pool.connect();
  let releaseError;
  try {
    await client.query('BEGIN ISOLATION LEVEL READ COMMITTED');
    // Serialize status changes, including the last-active-admin check.
    await client.query('LOCK TABLE users IN SHARE ROW EXCLUSIVE MODE');
    const result = await work(client);
    await client.query('COMMIT');
    return result;
  } catch (error) {
    try {
      await client.query('ROLLBACK');
    } catch (rollbackError) {
      releaseError = rollbackError;
    }
    throw error;
  } finally {
    client.release(releaseError);
  }
}

export async function hasActiveEngineerAppointments(id, db) {
  // Coordinate with lockEngineer() and engineer decision authentication.
  await db.query('SELECT id FROM users WHERE id = $1 FOR UPDATE', [id]);
  const { rows } = await db.query(
    `SELECT EXISTS (SELECT 1 FROM appointments WHERE engineer_id = $1
      AND status IN ('scheduled','confirmed')) AS active`, [id]);
  return rows[0].active;
}
