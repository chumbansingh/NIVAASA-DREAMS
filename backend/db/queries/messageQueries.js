import pool from '../../config/db.js';

export async function insertMessage({ name, email, phone, subject, message }, db) {
  if (!db) throw new Error('Message insertion requires a transaction connection');
  const { rows } = await db.query(
    `INSERT INTO messages (name, email, phone, subject, message)
     VALUES ($1, $2, $3, $4, $5)
     RETURNING id, created_at`,
    [name, email, phone ?? null, subject ?? null, message],
  );
  return rows[0];
}

export async function listMessages({ search, isRead, limit, offset }) {
  const { rows } = await pool.query(
    `WITH filtered AS (
       SELECT id, name, email, phone, subject, LEFT(message, 200) AS preview,
         is_read, created_at, updated_at
       FROM messages
       WHERE ($1::text IS NULL OR STRPOS(LOWER(name), LOWER($1)) > 0
         OR STRPOS(LOWER(email), LOWER($1)) > 0
         OR STRPOS(LOWER(COALESCE(subject, '')), LOWER($1)) > 0
         OR STRPOS(LOWER(message), LOWER($1)) > 0)
       AND ($2::boolean IS NULL OR is_read = $2)
     ), page_rows AS (
       SELECT * FROM filtered ORDER BY created_at DESC, id DESC LIMIT $3 OFFSET $4
     )
     SELECT (SELECT COUNT(*)::integer FROM filtered) AS total,
       COALESCE((SELECT JSON_AGG(page_rows ORDER BY created_at DESC, id DESC)
         FROM page_rows), '[]'::json) AS messages`,
    [search || null, isRead, limit, offset],
  );
  return rows[0];
}

export async function findMessageById(id) {
  const { rows } = await pool.query(
    `SELECT id, name, email, phone, subject, message, is_read, created_at, updated_at
     FROM messages WHERE id = $1`, [id],
  );
  return rows[0] ?? null;
}

export async function setMessageRead(id, isRead, db = pool) {
  const { rows } = await db.query(
    `UPDATE messages SET is_read = $2 WHERE id = $1
     RETURNING id, name, email, phone, subject, message, is_read, created_at, updated_at`,
    [id, isRead],
  );
  return rows[0] ?? null;
}

export async function deleteMessage(id, db = pool) {
  const { rows } = await db.query('DELETE FROM messages WHERE id = $1 RETURNING id', [id]);
  return rows[0] ?? null;
}