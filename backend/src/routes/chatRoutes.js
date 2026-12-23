import { Router } from 'express';
import { getChatHistory, sendChatMessage } from '../controllers/chatController.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router({ mergeParams: true });

router.use(requireAuth);

router.get('/', getChatHistory);
router.post('/', sendChatMessage);

export default router;
