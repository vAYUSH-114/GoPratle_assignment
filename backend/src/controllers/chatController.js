import { Message } from '../models/Message.js';
import { Participant } from '../models/Participant.js';
import { findMeetingByRoomId, userHasMeetingAccess } from '../services/meetingService.js';
import { ApiError } from '../utils/apiError.js';
import { sendSuccess } from '../utils/apiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { validateMessageInput } from '../utils/validators.js';

const ensureChatAccess = async (meeting, userId) => {
  if (userHasMeetingAccess(meeting, userId)) {
    return;
  }
  const hasJoined = await Participant.exists({
    meeting: meeting._id,
    user: userId,
  });
  if (!hasJoined) {
    throw new ApiError(
      403,
      'You do not have access to this meeting chat.',
      'CHAT_FORBIDDEN'
    );
  }
};

const serializeMessage = (message) => ({
  id: message._id.toString(),
  content: message.content,
  sender: {
    id: message.sender?._id?.toString() || message.sender?.toString(),
    name: message.sender?.name || 'Participant',
  },
  createdAt: message.createdAt,
});

export const getChatHistory = asyncHandler(async (req, res) => {
  const meeting = await findMeetingByRoomId(req.params.roomId);
  await ensureChatAccess(meeting, req.user._id);

  const messages = await Message.find({ meeting: meeting._id })
    .populate('sender', 'name')
    .sort({ createdAt: 1 })
    .limit(200);

  return sendSuccess(res, 200, 'Chat history retrieved.', {
    messages: messages.map(serializeMessage),
  });
});

export const sendChatMessage = asyncHandler(async (req, res) => {
  const meeting = await findMeetingByRoomId(req.params.roomId);
  await ensureChatAccess(meeting, req.user._id);

  if (meeting.status === 'ended' || meeting.status === 'cancelled') {
    throw new ApiError(
      410,
      meeting.status === 'cancelled'
        ? 'Cannot send messages to a cancelled meeting.'
        : 'Cannot send messages to an ended meeting.',
      meeting.status === 'cancelled' ? 'MEETING_CANCELLED' : 'MEETING_ENDED'
    );
  }

  const { isValid, error, content } = validateMessageInput(req.body || {});
  if (!isValid) {
    throw new ApiError(400, error, 'VALIDATION_ERROR');
  }

  const message = await Message.create({
    meeting: meeting._id,
    sender: req.user._id,
    content,
  });

  await message.populate('sender', 'name');

  return sendSuccess(res, 201, 'Message sent.', {
    message: serializeMessage(message),
  });
});
