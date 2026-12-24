import pool from '../../config/db.js';

export async function insertEngineer(input, passwordHash, db) {
  const { rows: [account] } = await db.query(
    `INSERT INTO users (full_name, email, password_hash, phone, role, password_change_required, temporary_password_expires_at)
     VALUES ($1, $2, $3, $4, 'engineer', TRUE, statement_timestamp() + interval '24 hours') RETURNING id`,
    [input.full_name, input.email, passwordHash, input.phone ?? null],
  );
  await db.query(
    `INSERT INTO engineer_profiles (user_id, discipline, designation, specialization)
     VALUES ($1, $2, $3, $4)`,
    [account.id, input.discipline, input.designation ?? null, input.specialization ?? null],
  );
  return findEngineer(account.id, db);
}

export async function findEngineer(id, db = pool) {
  const { rows } = await db.query(
    `SELECT u.id, u.full_name, u.email, u.phone, u.role, u.is_active,
       u.created_at, u.updated_at, p.discipline, p.designation, p.specialization,
       p.updated_at AS profile_updated_at
     FROM users u JOIN engineer_profiles p ON p.user_id = u.id
     WHERE u.id = $1 AND u.role = 'engineer'`, [id],
  );
  return rows[0] ?? null;
}

export async function listEngineers({ search, status, limit, offset }) {
  const active = status === undefined ? null : status === 'active';
  const { rows } = await pool.query(
    `WITH filtered AS (
       SELECT u.id, u.full_name, u.email, u.phone, u.role, u.is_active,
         u.created_at, u.updated_at, p.discipline, p.designation, p.specialization,
         p.updated_at AS profile_updated_at
       FROM users u JOIN engineer_profiles p ON p.user_id = u.id
       WHERE u.role = 'engineer'
         AND ($1::text IS NULL OR STRPOS(LOWER(u.full_name), LOWER($1)) > 0
           OR STRPOS(LOWER(u.email), LOWER($1)) > 0
           OR STRPOS(LOWER(p.discipline), LOWER($1)) > 0
           OR STRPOS(LOWER(COALESCE(p.specialization, '')), LOWER($1)) > 0
           OR STRPOS(LOWER(COALESCE(p.designation, '')), LOWER($1)) > 0)
         AND ($2::boolean IS NULL OR u.is_active = $2)
     ), page_rows AS (
       SELECT * FROM filtered ORDER BY created_at DESC, id DESC LIMIT $3 OFFSET $4
     ) SELECT (SELECT COUNT(*)::integer FROM filtered) AS total,
       COALESCE((SELECT JSON_AGG(page_rows ORDER BY created_at DESC, id DESC)
         FROM page_rows), '[]'::json) AS engineers`,
    [search || null, active, limit, offset],
  );
  return rows[0];
}

export async function updateEngineer(id, input, db) {
  const { rowCount } = await db.query(
    `UPDATE engineer_profiles
     SET discipline = COALESCE($2::varchar, discipline),
       designation = CASE WHEN $3::boolean THEN $4::varchar ELSE designation END,
       specialization = CASE WHEN $5::boolean THEN $6::varchar ELSE specialization END
     WHERE user_id = $1`,
    [id, input.discipline ?? null, input.designation !== undefined, input.designation ?? null,
      input.specialization !== undefined, input.specialization ?? null],
  );
  return rowCount ? findEngineer(id, db) : null;
}
