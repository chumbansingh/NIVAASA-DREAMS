import { Router } from 'express';
import { protect } from '../middleware/authMiddleware.js';
import { requireRole } from '../middleware/roleMiddleware.js';
import { validate } from '../middleware/validateMiddleware.js';
import { idSchema } from '../validators/commonValidator.js';
import { createEngineerSchema, updateEngineerSchema, listEngineersSchema } from '../validators/engineerValidator.js';
import { createEngineer, listEngineers, getOwnEngineer, getEngineer, updateEngineer } from '../controllers/engineerController.js';

const router = Router();
router.use(protect);
router.get('/me', requireRole('engineer'), getOwnEngineer);
router.use(requireRole('admin'));
router.get('/', validate(listEngineersSchema, 'query'), listEngineers);
router.post('/', validate(createEngineerSchema), createEngineer);
router.get('/:id', validate(idSchema, 'params'), getEngineer);
router.patch('/:id', validate(idSchema, 'params'), validate(updateEngineerSchema), updateEngineer);

export default router;
