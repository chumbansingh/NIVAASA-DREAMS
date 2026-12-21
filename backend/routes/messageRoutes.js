import { Router } from 'express';
import { createMessage, getAllMessages, getMessageById, updateMessageRead, deleteMessage }
  from '../controllers/messageController.js';
import { protect } from '../middleware/authMiddleware.js';
import { requireRole } from '../middleware/roleMiddleware.js';
import { validate } from '../middleware/validateMiddleware.js';
import { messageLimiter } from '../middleware/rateLimitMiddleware.js';
import { idSchema } from '../validators/commonValidator.js';
import { createMessageSchema, listMessagesSchema, updateMessageReadSchema }
  from '../validators/messageValidator.js';

const router = Router();
router.post('/', messageLimiter, validate(createMessageSchema), createMessage);

router.use(protect, requireRole('admin'));
router.get('/', validate(listMessagesSchema, 'query'), getAllMessages);
router.get('/:id', validate(idSchema, 'params'), getMessageById);
router.patch('/:id/read', validate(idSchema, 'params'), validate(updateMessageReadSchema), updateMessageRead);
router.delete('/:id', validate(idSchema, 'params'), deleteMessage);

export default router;