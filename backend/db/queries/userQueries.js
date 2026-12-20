import pool from '../../config/db.js';

export async function insertClient({ full_name, email, password_hash, phone }) {
  const { rows } = await pool.query(
    `INSERT INTO users (full_name, email, password_hash, phone, role)
     VALUES ($1, $2, $3, $4, 'client')
     RETURNING id, full_name, email, phone, role, is_active, created_at`,
    [full_name, email, password_hash, phone ?? null],
  );
  return rows[0];
}

export async function findUserForLogin(email) {
  const { rows } = await pool.query(
    `SELECT id, full_name, email, phone, role, is_active, created_at, password_hash
     FROM users WHERE email = $1`, [email],
  );
  return rows[0] ?? null;
}

export async function findUserById(id) {
  const { rows } = await pool.query(
    `SELECT id, full_name, email, phone, role, is_active, created_at
     FROM users WHERE id = $1`, [id],
  );
  return rows[0] ?? null;
}