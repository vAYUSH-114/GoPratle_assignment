import { Router } from 'express';
import {
  cancelMeeting,
  createMeeting,
  endMeeting,
  getMeetingByRoomId,
  getMeetings,
  getMeetingToken,
  joinMeeting,
  leaveMeeting,
} from '../controllers/meetingController.js';
import { requireAuth } from '../middleware/auth.js';
import chatRoutes from './chatRoutes.js';

const router = Router();

router.use(requireAuth);

router.post('/', createMeeting);
router.get('/', getMeetings);
router.get('/:roomId', getMeetingByRoomId);
router.post('/:roomId/join', joinMeeting);
router.post('/:roomId/leave', leaveMeeting);
router.post('/:roomId/cancel', cancelMeeting);
router.post('/:roomId/end', endMeeting);
router.post('/:roomId/token', getMeetingToken);

router.use('/:roomId/chat', chatRoutes);

export default router;
