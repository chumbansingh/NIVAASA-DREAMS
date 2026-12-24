import { Router } from 'express';
import { getMyAppointments, getAllAppointments, getAppointmentById,
  createAppointment, updateAppointment, getAssignedAppointments, getAssignedAppointment,
  assignEngineer, getAssignmentHistory, getOwnAssignmentHistory, respondToAssignment } from '../controllers/appointmentController.js';
import { protect } from '../middleware/authMiddleware.js';
import { requireRole } from '../middleware/roleMiddleware.js';
import { validate } from '../middleware/validateMiddleware.js';
import { idSchema } from '../validators/commonValidator.js';
import { appointmentFilterSchema, createAppointmentSchema,
  updateAppointmentSchema, assignEngineerSchema, assignmentDecisionSchema, assignmentHistorySchema } from '../validators/appointmentValidator.js';

const router = Router();
const admin = requireRole('admin');
router.use(protect);
router.get('/me', requireRole('client', 'admin'), validate(appointmentFilterSchema, 'query'), getMyAppointments);
router.get('/', admin, validate(appointmentFilterSchema, 'query'), getAllAppointments);
router.get('/assigned', requireRole('engineer'), validate(appointmentFilterSchema, 'query'), getAssignedAppointments);
router.get('/assigned/history', requireRole('engineer'), validate(assignmentHistorySchema, 'query'), getOwnAssignmentHistory);
router.get('/assigned/:id', requireRole('engineer'), validate(idSchema, 'params'), getAssignedAppointment);
router.patch('/assigned/:id/decision', requireRole('engineer'), validate(idSchema, 'params'), validate(assignmentDecisionSchema), respondToAssignment);
router.get('/:id/assignments', admin, validate(idSchema, 'params'), validate(assignmentHistorySchema, 'query'), getAssignmentHistory);
router.patch('/:id/assign', admin, validate(idSchema, 'params'), validate(assignEngineerSchema), assignEngineer);
router.get('/:id', requireRole('client', 'admin'), validate(idSchema, 'params'), getAppointmentById);
router.post('/', admin, validate(createAppointmentSchema), createAppointment);
router.patch('/:id', admin, validate(idSchema, 'params'), validate(updateAppointmentSchema), updateAppointment);
export default router;