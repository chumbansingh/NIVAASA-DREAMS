import { resetPassword } from '../controllers/authController.js';
import { adminPasswordResetSchema } from '../validators/authValidator.js';
import { passwordResetLimiter } from '../middleware/rateLimitMiddleware.js';
import { Router } from 'express';
import {
  getProfile, updateProfile, listUsers, getUserById, updateUserStatus,
} from '../controllers/userController.js';
import { protect } from '../middleware/authMiddleware.js';
import { requireRole } from '../middleware/roleMiddleware.js';
import { validate } from '../middleware/validateMiddleware.js';
import { idSchema } from '../validators/commonValidator.js';
import {
  updateProfileSchema, listUsersSchema, updateUserStatusSchema,
} from '../validators/userValidator.js';

const router = Router();
router.use(protect);

router.get('/me', getProfile);
router.patch('/me', validate(updateProfileSchema), updateProfile);

router.use(requireRole('admin'));
router.get('/', validate(listUsersSchema, 'query'), listUsers);
router.get('/:id', validate(idSchema, 'params'), getUserById);
router.post('/:id/password-reset', passwordResetLimiter, validate(idSchema, 'params'), validate(adminPasswordResetSchema), resetPassword);
router.patch('/:id/status', validate(idSchema, 'params'), validate(updateUserStatusSchema), updateUserStatus);

export default router;
