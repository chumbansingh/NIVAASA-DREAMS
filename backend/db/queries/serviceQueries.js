import pool from '../../config/db.js';

export async function listServices({ search, active, limit, offset }) {
  const { rows } = await pool.query(
    `WITH filtered AS (
       SELECT id, title, description, icon, image_url, is_active, created_at, updated_at
       FROM services
       WHERE ($1::text IS NULL OR STRPOS(LOWER(title), LOWER($1)) > 0
         OR STRPOS(LOWER(COALESCE(description, '')), LOWER($1)) > 0)
         AND ($2::boolean IS NULL OR is_active = $2)
     ), page_rows AS (
       SELECT * FROM filtered ORDER BY id LIMIT $3 OFFSET $4
     )
     SELECT (SELECT COUNT(*)::integer FROM filtered) AS total,
       COALESCE((SELECT JSON_AGG(page_rows ORDER BY id) FROM page_rows), '[]'::json) AS services`,
    [search || null, active, limit, offset],
  );
  return rows[0];
}

export async function findServiceById(id, activeOnly = true) {
  const { rows } = await pool.query(
    `SELECT id, title, description, icon, image_url, is_active, created_at, updated_at
     FROM services WHERE id = $1 AND (NOT $2::boolean OR is_active = TRUE)`,
    [id, activeOnly],
  );
  return rows[0] ?? null;
}

export async function insertService({ title, description, icon, image_url, is_active }, db = pool) {
  const { rows } = await db.query(
    `INSERT INTO services (title, description, icon, image_url, is_active)
     VALUES ($1, $2, $3, $4, $5)
     RETURNING id, title, description, icon, image_url, is_active, created_at, updated_at`,
    [title, description ?? null, icon ?? null, image_url ?? null, is_active ?? true],
  );
  return rows[0];
}

export async function updateService(id, input, db = pool) {
  const { title, description, icon, image_url, is_active } = input;
  const { rows } = await db.query(
    `UPDATE services
     SET title = COALESCE($2::varchar, title),
         description = CASE WHEN $3::boolean THEN $4::text ELSE description END,
         icon = CASE WHEN $5::boolean THEN $6::varchar ELSE icon END,
         image_url = CASE WHEN $7::boolean THEN $8::varchar ELSE image_url END,
         is_active = COALESCE($9::boolean, is_active)
     WHERE id = $1
     RETURNING id, title, description, icon, image_url, is_active, created_at, updated_at`,
    [id, title ?? null, description !== undefined, description ?? null,
      icon !== undefined, icon ?? null, image_url !== undefined, image_url ?? null,
      is_active ?? null],
  );
  return rows[0] ?? null;
}