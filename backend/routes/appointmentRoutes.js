import { Router } from 'express';
import { getMyAppointments, getAllAppointments, getAppointmentById,
  createAppointment, updateAppointment } from '../controllers/appointmentController.js';
import { protect } from '../middleware/authMiddleware.js';
import { requireRole } from '../middleware/roleMiddleware.js';
import { validate } from '../middleware/validateMiddleware.js';
import { idSchema } from '../validators/commonValidator.js';
import { appointmentFilterSchema, createAppointmentSchema,
  updateAppointmentSchema } from '../validators/appointmentValidator.js';

const router = Router();
const admin = requireRole('admin');
router.use(protect);
router.get('/me', requireRole('client', 'admin'), validate(appointmentFilterSchema, 'query'), getMyAppointments);
router.get('/', admin, validate(appointmentFilterSchema, 'query'), getAllAppointments);
router.get('/:id', requireRole('client', 'admin'), validate(idSchema, 'params'), getAppointmentById);
router.post('/', admin, validate(createAppointmentSchema), createAppointment);
router.patch('/:id', admin, validate(idSchema, 'params'), validate(updateAppointmentSchema), updateAppointment);
export default router;