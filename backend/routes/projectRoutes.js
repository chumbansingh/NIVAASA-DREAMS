import { Router } from 'express';
import { getProjects, getAllProjectsAdmin, getProjectById, getAdminProjectById,
  createProject, updateProject, deleteProject } from '../controllers/projectController.js';
import { protect } from '../middleware/authMiddleware.js';
import { requireRole } from '../middleware/roleMiddleware.js';
import { validate } from '../middleware/validateMiddleware.js';
import { idSchema } from '../validators/commonValidator.js';
import { createProjectSchema, updateProjectSchema, projectFilterSchema,
  adminProjectFilterSchema } from '../validators/projectValidator.js';

const router = Router();
const admin = [protect, requireRole('admin')];
const id = validate(idSchema, 'params');
const update = validate(updateProjectSchema);

router.get('/', validate(projectFilterSchema, 'query'), getProjects);
router.get('/admin/all', ...admin, validate(adminProjectFilterSchema, 'query'), getAllProjectsAdmin);
router.get('/admin/:id', ...admin, id, getAdminProjectById);
router.get('/:id', id, getProjectById);
router.post('/', ...admin, validate(createProjectSchema), createProject);
router.patch('/:id', ...admin, id, update, updateProject);
router.put('/:id', ...admin, id, update, updateProject);
router.delete('/:id', ...admin, id, deleteProject);
export default router;