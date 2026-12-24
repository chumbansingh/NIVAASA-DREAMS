import { Router } from 'express';
import {
  getServices, getAllServicesAdmin, getServiceById, getAdminServiceById,
  createService, updateService, deleteService,
} from '../controllers/serviceController.js';
import { protect } from '../middleware/authMiddleware.js';
import { requireRole } from '../middleware/roleMiddleware.js';
import { validate } from '../middleware/validateMiddleware.js';
import { idSchema } from '../validators/commonValidator.js';
import {
  createServiceSchema, updateServiceSchema, listServicesSchema, listAdminServicesSchema,
} from '../validators/serviceValidator.js';

const router = Router();
const admin = [protect, requireRole('admin')];
const id = validate(idSchema, 'params');
const update = validate(updateServiceSchema);

router.get('/', validate(listServicesSchema, 'query'), getServices);
router.get('/admin/all', ...admin, validate(listAdminServicesSchema, 'query'), getAllServicesAdmin);
router.get('/admin/:id', ...admin, id, getAdminServiceById);
router.get('/:id', id, getServiceById);
router.post('/', ...admin, validate(createServiceSchema), createService);
router.patch('/:id', ...admin, id, update, updateService);
// Keep legacy routes until frontend integration; DELETE only deactivates.
router.put('/:id', ...admin, id, update, updateService);
router.delete('/:id', ...admin, id, deleteService);

export default router;