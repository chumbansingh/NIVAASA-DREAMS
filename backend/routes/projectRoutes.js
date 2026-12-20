import { Router } from 'express';
import { getProjects, getAllProjectsAdmin, getProjectById, createProject, updateProject, deleteProject } from '../controllers/projectController.js';
import { protect } from '../middleware/authMiddleware.js';
import { requireRole } from '../middleware/roleMiddleware.js';
import { validate } from '../middleware/validateMiddleware.js';
import { idSchema } from '../validators/commonValidator.js';
import { createProjectSchema, updateProjectSchema, projectFilterSchema } from '../validators/projectValidator.js';

const router = Router();
router.get('/', validate(projectFilterSchema, 'query'), getProjects);
router.get('/admin/all', protect, requireRole('admin'), getAllProjectsAdmin);
router.get('/:id', validate(idSchema, 'params'), getProjectById);
router.post('/', protect, requireRole('admin'), validate(createProjectSchema), createProject);
router.put('/:id', protect, requireRole('admin'), validate(idSchema, 'params'), validate(updateProjectSchema), updateProject);
router.delete('/:id', protect, requireRole('admin'), validate(idSchema, 'params'), deleteProject);
export default router;