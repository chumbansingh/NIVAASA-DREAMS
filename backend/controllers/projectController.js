import pool from '../config/db.js';
import { AppError, success } from '../utils/http.js';

// Temporary compatibility controller; move SQL into queries in Phase 3C.
export async function getProjects(req, res) {
  const { status, category } = req.validated.query;
  const { rows } = await pool.query(
    `SELECT id, title, description, location, category, status, start_date, completion_date, cover_image, images, created_at, updated_at
     FROM projects WHERE is_published = TRUE
     AND ($1::text IS NULL OR status = $1) AND ($2::text IS NULL OR category = $2)
     ORDER BY created_at DESC, id DESC`, [status ?? null, category ?? null],
  );
  return success(res, rows, 'Projects retrieved');
}
export async function getProjectById(req, res) {
  const { rows } = await pool.query(
    `SELECT id, title, description, location, category, status, start_date, completion_date, cover_image, images, created_at, updated_at
     FROM projects WHERE id = $1 AND is_published = TRUE`, [req.validated.params.id],
  );
  if (!rows.length) throw new AppError(404, 'Project not found');
  return success(res, rows[0], 'Project retrieved');
}
export async function getAllProjectsAdmin(req, res) {
  const { rows } = await pool.query('SELECT * FROM projects ORDER BY created_at DESC, id DESC');
  return success(res, rows, 'Projects retrieved');
}
export async function createProject(req, res) {
  const { title, description, location, category, status, client_name, start_date, completion_date, cover_image, images, is_published } = req.validated.body;
  const { rows } = await pool.query(
    `INSERT INTO projects (title, description, location, category, status, client_name, start_date, completion_date, cover_image, images, is_published)
     VALUES ($1, $2, $3, $4, COALESCE($5, 'ongoing'), $6, $7, $8, $9, $10, COALESCE($11, FALSE)) RETURNING *`,
    [title, description ?? null, location ?? null, category ?? null, status ?? null, client_name ?? null,
     start_date ?? null, completion_date ?? null, cover_image ?? null, images ?? [], is_published ?? null],
  );
  return success(res, rows[0], 'Project created', 201);
}
export async function updateProject(req, res) {
  const { title, description, location, category, status, client_name, start_date, completion_date, cover_image, images, is_published } = req.validated.body;
  const { rows } = await pool.query(
    `UPDATE projects SET title = COALESCE($1, title), description = COALESCE($2, description), location = COALESCE($3, location),
     category = COALESCE($4, category), status = COALESCE($5, status), client_name = COALESCE($6, client_name),
     start_date = COALESCE($7, start_date), completion_date = COALESCE($8, completion_date), cover_image = COALESCE($9, cover_image),
     images = COALESCE($10, images), is_published = COALESCE($11, is_published) WHERE id = $12 RETURNING *`,
    [title ?? null, description ?? null, location ?? null, category ?? null, status ?? null, client_name ?? null,
     start_date ?? null, completion_date ?? null, cover_image ?? null, images ?? null, is_published ?? null, req.validated.params.id],
  );
  if (!rows.length) throw new AppError(404, 'Project not found');
  return success(res, rows[0], 'Project updated');
}
export async function deleteProject(req, res) {
  const { rows } = await pool.query('DELETE FROM projects WHERE id = $1 RETURNING id', [req.validated.params.id]);
  if (!rows.length) throw new AppError(404, 'Project not found');
  return success(res, rows[0], 'Project deleted');
}