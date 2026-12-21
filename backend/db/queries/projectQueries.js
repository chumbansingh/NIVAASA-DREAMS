import pool from '../../config/db.js';

export async function listProjects({ search, category, status, published, admin, limit, offset }) {
  const { rows } = await pool.query(
    `WITH filtered AS (
       SELECT id, title, description, location, category, status, client_name,
              start_date, completion_date, cover_image, images, is_published, created_at, updated_at
       FROM projects
       WHERE ($1::text IS NULL OR STRPOS(LOWER(title), LOWER($1)) > 0
         OR STRPOS(LOWER(COALESCE(description, '')), LOWER($1)) > 0
         OR STRPOS(LOWER(COALESCE(location, '')), LOWER($1)) > 0)
         AND ($2::text IS NULL OR LOWER(category) = LOWER($2))
         AND ($3::text IS NULL OR status = $3)
         AND ($4::boolean IS NULL OR is_published = $4)
         AND ($5::boolean OR is_published)
     ), page_rows AS (
       SELECT * FROM filtered ORDER BY created_at DESC, id DESC LIMIT $6 OFFSET $7
     )
     SELECT (SELECT COUNT(*)::integer FROM filtered) AS total,
       COALESCE((SELECT JSONB_AGG(
         CASE WHEN $5::boolean THEN TO_JSONB(page_rows)
         ELSE TO_JSONB(page_rows) - 'client_name' - 'is_published' END
         ORDER BY created_at DESC, id DESC
       ) FROM page_rows), '[]'::jsonb) AS projects`,
    [search || null, category ?? null, status ?? null, published, admin, limit, offset],
  );
  return rows[0];
}

export async function findProjectById(id, admin = false) {
  const { rows } = await pool.query(
    `SELECT CASE WHEN $2::boolean THEN TO_JSONB(p)
       ELSE TO_JSONB(p) - 'client_name' - 'is_published' END AS project
     FROM (
       SELECT id, title, description, location, category, status, client_name,
              start_date, completion_date, cover_image, images, is_published, created_at, updated_at
       FROM projects WHERE id = $1 AND ($2::boolean OR is_published)
     ) AS p`, [id, admin],
  );
  return rows[0]?.project ?? null;
}

export async function insertProject(input, db = pool) {
  const { title, description, location, category, status, client_name,
    start_date, completion_date, cover_image, images, is_published } = input;
  const { rows } = await db.query(
    `INSERT INTO projects (title, description, location, category, status, client_name,
       start_date, completion_date, cover_image, images, is_published)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
     RETURNING id, title, description, location, category, status, client_name,
       start_date::text, completion_date::text, cover_image, images, is_published, created_at, updated_at`,
    [title, description ?? null, location ?? null, category ?? null, status ?? 'ongoing',
      client_name ?? null, start_date ?? null, completion_date ?? null, cover_image ?? null,
      images ?? [], is_published ?? false],
  );
  return rows[0];
}

export async function updateProject(id, input, db = pool) {
  const { title, description, location, category, status, client_name,
    start_date, completion_date, cover_image, images, is_published } = input;
  const { rows } = await db.query(
    `UPDATE projects SET
       title = COALESCE($2::varchar, title),
       description = CASE WHEN $3::boolean THEN $4::text ELSE description END,
       location = CASE WHEN $5::boolean THEN $6::varchar ELSE location END,
       category = CASE WHEN $7::boolean THEN $8::varchar ELSE category END,
       status = COALESCE($9::varchar, status),
       client_name = CASE WHEN $10::boolean THEN $11::varchar ELSE client_name END,
       start_date = CASE WHEN $12::boolean THEN $13::date ELSE start_date END,
       completion_date = CASE WHEN $14::boolean THEN $15::date ELSE completion_date END,
       cover_image = CASE WHEN $16::boolean THEN $17::varchar ELSE cover_image END,
       images = COALESCE($18::text[], images),
       is_published = COALESCE($19::boolean, is_published)
     WHERE id = $1
     RETURNING id, title, description, location, category, status, client_name,
       start_date::text, completion_date::text, cover_image, images, is_published, created_at, updated_at`,
    [id, title ?? null, description !== undefined, description ?? null,
      location !== undefined, location ?? null, category !== undefined, category ?? null,
      status ?? null, client_name !== undefined, client_name ?? null,
      start_date !== undefined, start_date ?? null, completion_date !== undefined, completion_date ?? null,
      cover_image !== undefined, cover_image ?? null, images ?? null, is_published ?? null],
  );
  return rows[0] ?? null;
}

export async function deleteDraftProject(id, db = pool) {
  const { rows } = await db.query(
    'DELETE FROM projects WHERE id = $1 AND NOT is_published RETURNING id', [id],
  );
  return rows[0] ?? null;
}