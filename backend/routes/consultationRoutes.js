import { Router } from 'express';
import { createConsultation, getMyConsultations, getAllConsultations,
  getConsultationById, updateConsultationStatus } from '../controllers/consultationController.js';
import { protect } from '../middleware/authMiddleware.js';
import { requireRole } from '../middleware/roleMiddleware.js';
import { validate } from '../middleware/validateMiddleware.js';
import { consultationLimiter } from '../middleware/rateLimitMiddleware.js';
import { idSchema } from '../validators/commonValidator.js';
import { createConsultationSchema, consultationFilterSchema,
  updateConsultationStatusSchema } from '../validators/consultationValidator.js';

const router = Router();
router.post('/', protect, requireRole('client', 'admin'), consultationLimiter, validate(createConsultationSchema), createConsultation);
router.get('/me', protect, requireRole('client', 'admin'), validate(consultationFilterSchema, 'query'), getMyConsultations);
router.get('/', protect, requireRole('admin'), validate(consultationFilterSchema, 'query'), getAllConsultations);
router.get('/:id', protect, requireRole('client', 'admin'), validate(idSchema, 'params'), getConsultationById);
router.patch('/:id/status', protect, requireRole('admin'), validate(idSchema, 'params'),
  validate(updateConsultationStatusSchema), updateConsultationStatus);

export default router;
