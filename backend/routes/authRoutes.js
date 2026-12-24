import { Router } from 'express';
import { register, login, logout, getMe, updatePassword } from '../controllers/authController.js';
import { registerSchema, loginSchema, passwordChangeSchema } from '../validators/authValidator.js';
import { validate } from '../middleware/validateMiddleware.js';
import { protectForPasswordChange } from '../middleware/authMiddleware.js';
import { loginLimiter, registerLimiter, passwordChangeLimiter } from '../middleware/rateLimitMiddleware.js';

const router = Router();
router.post('/register', registerLimiter, validate(registerSchema), register);
router.post('/login', loginLimiter, validate(loginSchema), login);
router.post('/logout', logout);
router.get('/me', protectForPasswordChange, getMe);
router.patch('/password', protectForPasswordChange, passwordChangeLimiter, validate(passwordChangeSchema), updatePassword);
export default router;
