import { Router } from 'express';
import { getServices, getAllServicesAdmin, getServiceById, createService, updateService, deleteService } from '../controllers/serviceController.js';
import { protect } from '../middleware/authMiddleware.js';
import { requireRole } from '../middleware/roleMiddleware.js';
import { validate } from '../middleware/validateMiddleware.js';
import { idSchema } from '../validators/commonValidator.js';
import { createServiceSchema, updateServiceSchema } from '../validators/serviceValidator.js';

const router = Router();
router.get('/', getServices);
router.get('/admin/all', protect, requireRole('admin'), getAllServicesAdmin);
router.get('/:id', validate(idSchema, 'params'), getServiceById);
router.post('/', protect, requireRole('admin'), validate(createServiceSchema), createService);
router.put('/:id', protect, requireRole('admin'), validate(idSchema, 'params'), validate(updateServiceSchema), updateService);
router.delete('/:id', protect, requireRole('admin'), validate(idSchema, 'params'), deleteService);
export default router;