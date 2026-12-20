import pool from '../config/db.js';
import { AppError, success } from '../utils/http.js';

// Temporary compatibility controller; move SQL into queries in Phase 3B.
export async function getServices(req, res) {
  const { rows } = await pool.query('SELECT * FROM services WHERE is_active = TRUE ORDER BY id');
  return success(res, rows, 'Services retrieved');
}
export async function getAllServicesAdmin(req, res) {
  const { rows } = await pool.query('SELECT * FROM services ORDER BY id');
  return success(res, rows, 'Services retrieved');
}
export async function getServiceById(req, res) {
  const { rows } = await pool.query('SELECT * FROM services WHERE id = $1 AND is_active = TRUE', [req.validated.params.id]);
  if (!rows.length) throw new AppError(404, 'Service not found');
  return success(res, rows[0], 'Service retrieved');
}
export async function createService(req, res) {
  const { title, description, icon, image_url, is_active } = req.validated.body;
  const { rows } = await pool.query(
    `INSERT INTO services (title, description, icon, image_url, is_active)
     VALUES ($1, $2, $3, $4, COALESCE($5, TRUE)) RETURNING *`,
    [title, description ?? null, icon ?? null, image_url ?? null, is_active ?? null],
  );
  return success(res, rows[0], 'Service created', 201);
}
export async function updateService(req, res) {
  const { title, description, icon, image_url, is_active } = req.validated.body;
  const { rows } = await pool.query(
    `UPDATE services SET title = COALESCE($1, title), description = COALESCE($2, description),
     icon = COALESCE($3, icon), image_url = COALESCE($4, image_url), is_active = COALESCE($5, is_active)
     WHERE id = $6 RETURNING *`,
    [title ?? null, description ?? null, icon ?? null, image_url ?? null, is_active ?? null, req.validated.params.id],
  );
  if (!rows.length) throw new AppError(404, 'Service not found');
  return success(res, rows[0], 'Service updated');
}
export async function deleteService(req, res) {
  const { rows } = await pool.query('UPDATE services SET is_active = FALSE WHERE id = $1 RETURNING id', [req.validated.params.id]);
  if (!rows.length) throw new AppError(404, 'Service not found');
  return success(res, rows[0], 'Service deactivated');
}