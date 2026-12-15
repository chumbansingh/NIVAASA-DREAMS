const pool = require('../config/db');

const isValidId = (id) => Number.isInteger(Number(id));

// GET /api/services  (public, active only)
const getServices = async (req, res, next) => {
  try {
    const result = await pool.query(
      'SELECT * FROM services WHERE is_active = TRUE ORDER BY id'
    );
    res.json(result.rows);
  } catch (err) {
    next(err);
  }
};

// GET /api/services/admin/all  (admin, includes inactive)
const getAllServicesAdmin = async (req, res, next) => {
  try {
    const result = await pool.query('SELECT * FROM services ORDER BY id');
    res.json(result.rows);
  } catch (err) {
    next(err);
  }
};

// GET /api/services/:id  (public)
const getServiceById = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!isValidId(id)) return res.status(400).json({ message: 'Invalid service id' });

    const result = await pool.query(
      'SELECT * FROM services WHERE id = $1 AND is_active = TRUE',
      [id]
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'Service not found' });
    }
    res.json(result.rows[0]);
  } catch (err) {
    next(err);
  }
};

// POST /api/services  (admin)
const createService = async (req, res, next) => {
  try {
    const { title, description, icon, image_url } = req.body;
    if (!title) return res.status(400).json({ message: 'Title is required' });

    const result = await pool.query(
      `INSERT INTO services (title, description, icon, image_url)
       VALUES ($1, $2, $3, $4) RETURNING *`,
      [title.trim(), description || null, icon || null, image_url || null]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) {
    next(err);
  }
};

// PUT /api/services/:id  (admin)
const updateService = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!isValidId(id)) return res.status(400).json({ message: 'Invalid service id' });

    const { title, description, icon, image_url, is_active } = req.body;

    const result = await pool.query(
      `UPDATE services SET
         title       = COALESCE($1, title),
         description = COALESCE($2, description),
         icon        = COALESCE($3, icon),
         image_url   = COALESCE($4, image_url),
         is_active   = COALESCE($5, is_active),
         updated_at  = NOW()
       WHERE id = $6 RETURNING *`,
      [title ?? null, description ?? null, icon ?? null, image_url ?? null, is_active ?? null, id]
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'Service not found' });
    }
    res.json(result.rows[0]);
  } catch (err) {
    next(err);
  }
};

// DELETE /api/services/:id  (admin)
const deleteService = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!isValidId(id)) return res.status(400).json({ message: 'Invalid service id' });

    const result = await pool.query('DELETE FROM services WHERE id = $1 RETURNING id', [id]);
    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'Service not found' });
    }
    res.json({ message: 'Service deleted' });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  getServices,
  getAllServicesAdmin,
  getServiceById,
  createService,
  updateService,
  deleteService,
};