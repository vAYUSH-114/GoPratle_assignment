import { Meeting } from '../models/Meeting.js';
import { Participant } from '../models/Participant.js';
import { closeLiveKitRoom, generateLiveKitToken } from '../services/livekitService.js';
import {
  createUniqueRoomId,
  ensureUserCanJoinMeeting,
  findMeetingByRoomId,
  reconcileAndGetActiveParticipants,
  serializeMeeting,
} from '../services/meetingService.js';
import { ApiError } from '../utils/apiError.js';
import { sendSuccess } from '../utils/apiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const recordParticipantJoin = async (meeting, userId) => {
  const uid = userId.toString();

  await Participant.findOneAndUpdate(
    { meeting: meeting._id, user: userId, status: 'joined' },
    {
      $setOnInsert: {
        meeting: meeting._id,
        user: userId,
        joinedAt: new Date(),
        status: 'joined',
      },
    },
    { upsert: true, new: true }
  );

  let updated = false;
  const alreadyListed = (meeting.participants || []).some(
    (p) => (p?._id?.toString() || p?.toString()) === uid
  );
  if (!alreadyListed) {
    meeting.participants.push(userId);
    updated = true;
  }

  if (meeting.status === 'scheduled') {
    meeting.status = 'live';
    meeting.startedAt = meeting.startedAt || new Date();
    updated = true;
  }

  if (updated) {
    await meeting.save();
  }
};

export const createMeeting = asyncHandler(async (req, res) => {
  const rawTitle = typeof req.body?.title === 'string' ? req.body.title.trim() : '';
  if (rawTitle.length > 120) {
    throw new ApiError(400, 'Meeting title cannot exceed 120 characters.', 'VALIDATION_ERROR');
  }

  const roomId = await createUniqueRoomId();
  const meeting = await Meeting.create({
    roomId,
    title: rawTitle || `${req.user.name.split(' ')[0]}'s Meeting`,
    host: req.user._id,
    participants: [req.user._id],
    status: 'scheduled',
  });

  await meeting.populate('host', 'name email');
  await meeting.populate('participants', 'name email');

  return sendSuccess(res, 201, 'Meeting created successfully.', {
    meeting: serializeMeeting(meeting, [], req.user._id),
  });
});

export const getMeetings = asyncHandler(async (req, res) => {
  const meetings = await Meeting.find({
    $or: [{ host: req.user._id }, { participants: req.user._id }],
  })
    .populate('host', 'name email')
    .populate('participants', 'name email')
    .sort({ createdAt: -1 })
    .limit(50);

  const meetingIds = meetings.map((m) => m._id);
  const activeRecords = await Participant.find({
    meeting: { $in: meetingIds },
    status: 'joined',
  }).populate('user', 'name email');

  const recordsByMeeting = new Map();
  for (const record of activeRecords) {
    const key = record.meeting.toString();
    if (!recordsByMeeting.has(key)) {
      recordsByMeeting.set(key, []);
    }
    recordsByMeeting.get(key).push(record);
  }

  const serialized = meetings.map((meeting) =>
    serializeMeeting(meeting, recordsByMeeting.get(meeting._id.toString()) || [], req.user._id)
  );

  return sendSuccess(res, 200, 'Meetings retrieved successfully.', {
    meetings: serialized,
  });
});

export const getMeetingByRoomId = asyncHandler(async (req, res) => {
  const meeting = await findMeetingByRoomId(req.params.roomId);
  const activeParticipants =
    meeting.status === 'ended' || meeting.status === 'cancelled'
      ? []
      : await reconcileAndGetActiveParticipants(meeting);

  return sendSuccess(res, 200, 'Meeting details retrieved.', {
    meeting: serializeMeeting(meeting, activeParticipants, req.user._id),
  });
});

export const joinMeeting = asyncHandler(async (req, res) => {
  const meeting = await findMeetingByRoomId(req.params.roomId);
  const { alreadyJoined } = await ensureUserCanJoinMeeting(meeting, req.user._id);

  if (!alreadyJoined) {
    await recordParticipantJoin(meeting, req.user._id);
  } else if (meeting.status === 'scheduled') {
    meeting.status = 'live';
    meeting.startedAt = meeting.startedAt || new Date();
    await meeting.save();
  }

  await meeting.populate('participants', 'name email');
  const activeParticipants = await Participant.find({
    meeting: meeting._id,
    status: 'joined',
  }).populate('user', 'name email');

  return sendSuccess(res, 200, 'Joined meeting successfully.', {
    meeting: serializeMeeting(meeting, activeParticipants, req.user._id),
  });
});

export const leaveMeeting = asyncHandler(async (req, res) => {
  const meeting = await findMeetingByRoomId(req.params.roomId);

  await Participant.updateMany(
    { meeting: meeting._id, user: req.user._id, status: 'joined' },
    { $set: { status: 'left', leftAt: new Date() } }
  );

  const remaining = await Participant.find({
    meeting: meeting._id,
    status: 'joined',
  }).populate('user', 'name email');

  return sendSuccess(res, 200, 'Left meeting successfully.', {
    meeting: serializeMeeting(meeting, remaining, req.user._id),
  });
});

export const cancelMeeting = asyncHandler(async (req, res) => {
  const meeting = await findMeetingByRoomId(req.params.roomId);
  const hostId = meeting.host?._id?.toString() || meeting.host?.toString();

  if (hostId !== req.user._id.toString()) {
    throw new ApiError(403, 'Only the meeting host can cancel this meeting.', 'FORBIDDEN');
  }

  if (meeting.status === 'cancelled') {
    return sendSuccess(res, 200, 'Meeting is already cancelled.', {
      meeting: serializeMeeting(meeting, [], req.user._id),
    });
  }

  if (meeting.status === 'ended') {
    throw new ApiError(400, 'Ended meetings cannot be cancelled.', 'INVALID_STATUS');
  }

  if (meeting.status === 'live') {
    throw new ApiError(
      400,
      'This meeting is already live. Use End Meeting instead.',
      'MEETING_LIVE'
    );
  }

  meeting.status = 'cancelled';
  meeting.endedAt = new Date();
  await meeting.save();

  await Participant.updateMany(
    { meeting: meeting._id, status: 'joined' },
    { $set: { status: 'left', leftAt: new Date() } }
  );

  await closeLiveKitRoom(meeting.roomId);

  return sendSuccess(res, 200, 'Meeting cancelled successfully.', {
    meeting: serializeMeeting(meeting, [], req.user._id),
  });
});

export const endMeeting = asyncHandler(async (req, res) => {
  const meeting = await findMeetingByRoomId(req.params.roomId);
  const hostId = meeting.host?._id?.toString() || meeting.host?.toString();

  if (hostId !== req.user._id.toString()) {
    throw new ApiError(403, 'Only the meeting host can end this meeting.', 'FORBIDDEN');
  }

  if (meeting.status !== 'ended') {
    meeting.status = 'ended';
    meeting.endedAt = new Date();
    await meeting.save();
  }

  await Participant.updateMany(
    { meeting: meeting._id, status: 'joined' },
    { $set: { status: 'left', leftAt: new Date() } }
  );

  await closeLiveKitRoom(meeting.roomId);

  return sendSuccess(res, 200, 'Meeting ended successfully.', {
    meeting: serializeMeeting(meeting, [], req.user._id),
  });
});

export const getMeetingToken = asyncHandler(async (req, res) => {
  const meeting = await findMeetingByRoomId(req.params.roomId);
  const { alreadyJoined } = await ensureUserCanJoinMeeting(meeting, req.user._id);

  // Generate LiveKit token first so we don't mark the user joined if LiveKit isn't configured
  const { token, url } = await generateLiveKitToken({
    roomId: meeting.roomId,
    user: req.user,
  });

  if (!alreadyJoined) {
    await recordParticipantJoin(meeting, req.user._id);
  }

  await meeting.populate('participants', 'name email');
  const activeParticipants = await Participant.find({
    meeting: meeting._id,
    status: 'joined',
  }).populate('user', 'name email');

  return sendSuccess(res, 200, 'LiveKit token generated successfully.', {
    token,
    url,
    roomId: meeting.roomId,
    participantIdentity: req.user._id.toString(),
    participantName: req.user.name,
    meeting: serializeMeeting(meeting, activeParticipants, req.user._id),
  });
});
