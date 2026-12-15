const pool = require('../config/db');

const isValidId = (id) => Number.isInteger(Number(id));

// GET /api/projects?status=completed&category=Residential  (public)
const getProjects = async (req, res, next) => {
  try {
    const { status, category } = req.query;
    const conditions = [];
    const values = [];

    if (status) {
      values.push(status);
      conditions.push(`status = $${values.length}`);
    }
    if (category) {
      values.push(category);
      conditions.push(`category = $${values.length}`);
    }

    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    const result = await pool.query(
      `SELECT * FROM projects ${where} ORDER BY created_at DESC`,
      values
    );
    res.json(result.rows);
  } catch (err) {
    next(err);
  }
};

// GET /api/projects/:id  (public)
const getProjectById = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!isValidId(id)) return res.status(400).json({ message: 'Invalid project id' });

    const result = await pool.query('SELECT * FROM projects WHERE id = $1', [id]);
    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'Project not found' });
    }
    res.json(result.rows[0]);
  } catch (err) {
    next(err);
  }
};

// POST /api/projects  (admin)
const createProject = async (req, res, next) => {
  try {
    const {
      title, description, location, category, status,
      client_name, start_date, completion_date, cover_image, images,
    } = req.body;

    if (!title) return res.status(400).json({ message: 'Title is required' });

    const result = await pool.query(
      `INSERT INTO projects
         (title, description, location, category, status, client_name,
          start_date, completion_date, cover_image, images)
       VALUES ($1, $2, $3, $4, COALESCE($5, 'ongoing'), $6, $7, $8, $9, $10)
       RETURNING *`,
      [
        title.trim(), description || null, location || null, category || null,
        status || null, client_name || null, start_date || null,
        completion_date || null, cover_image || null, images || [],
      ]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) {
    next(err);
  }
};

// PUT /api/projects/:id  (admin)
const updateProject = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!isValidId(id)) return res.status(400).json({ message: 'Invalid project id' });

    const {
      title, description, location, category, status,
      client_name, start_date, completion_date, cover_image, images,
    } = req.body;

    const result = await pool.query(
      `UPDATE projects SET
         title           = COALESCE($1, title),
         description     = COALESCE($2, description),
         location        = COALESCE($3, location),
         category        = COALESCE($4, category),
         status          = COALESCE($5, status),
         client_name     = COALESCE($6, client_name),
         start_date      = COALESCE($7, start_date),
         completion_date = COALESCE($8, completion_date),
         cover_image     = COALESCE($9, cover_image),
         images          = COALESCE($10, images),
         updated_at      = NOW()
       WHERE id = $11 RETURNING *`,
      [
        title ?? null, description ?? null, location ?? null, category ?? null,
        status ?? null, client_name ?? null, start_date ?? null,
        completion_date ?? null, cover_image ?? null, images ?? null, id,
      ]
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'Project not found' });
    }
    res.json(result.rows[0]);
  } catch (err) {
    next(err);
  }
};

// DELETE /api/projects/:id  (admin)
const deleteProject = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!isValidId(id)) return res.status(400).json({ message: 'Invalid project id' });

    const result = await pool.query('DELETE FROM projects WHERE id = $1 RETURNING id', [id]);
    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'Project not found' });
    }
    res.json({ message: 'Project deleted' });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  getProjects,
  getProjectById,
  createProject,
  updateProject,
  deleteProject,
};