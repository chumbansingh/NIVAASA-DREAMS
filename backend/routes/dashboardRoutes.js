import { Router } from 'express';
import { protect } from '../middleware/authMiddleware.js';
import { requireRole } from '../middleware/roleMiddleware.js';
import { getAdminDashboard } from '../controllers/dashboardController.js';

const router = Router();
router.get('/', protect, requireRole('admin'), getAdminDashboard);

export default router;