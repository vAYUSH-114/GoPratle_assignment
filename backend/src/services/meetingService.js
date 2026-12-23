import { Meeting } from '../models/Meeting.js';
import { Participant } from '../models/Participant.js';
import { ApiError } from '../utils/apiError.js';
import { generateRoomId, isValidRoomIdFormat } from '../utils/roomId.js';
import { listLiveKitParticipantIdentities } from './livekitService.js';

export const MAX_MEETING_PARTICIPANTS = 2;
const STALE_JOIN_GRACE_MS = 45 * 1000;

export const createUniqueRoomId = async () => {
  for (let attempt = 0; attempt < 5; attempt += 1) {
    const candidate = generateRoomId();
    const existing = await Meeting.exists({ roomId: candidate });
    if (!existing) return candidate;
  }
  throw new ApiError(500, 'Could not generate a unique room ID. Please try again.', 'ROOM_ID_ERROR');
};

export const findMeetingByRoomId = async (roomId) => {
  const normalized = typeof roomId === 'string' ? roomId.trim().toLowerCase() : '';
  if (!isValidRoomIdFormat(normalized)) {
    throw new ApiError(400, 'Invalid meeting link or room ID format.', 'INVALID_ROOM_ID');
  }

  const meeting = await Meeting.findOne({ roomId: normalized })
    .populate('host', 'name email')
    .populate('participants', 'name email');

  if (!meeting) {
    throw new ApiError(404, 'Meeting not found. Please check the link and try again.', 'MEETING_NOT_FOUND');
  }

  return meeting;
};

// Reconciles stale DB participant rows against LiveKit's authoritative room membership.
// Only marks a DB participant as left if they joined more than STALE_JOIN_GRACE_MS ago
// so a user currently exchanging a token and connecting is never prematurely evicted.
export const reconcileAndGetActiveParticipants = async (meeting) => {
  const activeRecords = await Participant.find({
    meeting: meeting._id,
    status: 'joined',
  })
    .populate('user', 'name email')
    .sort({ joinedAt: 1 });

  if (activeRecords.length === 0) {
    return [];
  }

  const liveIdentities = await listLiveKitParticipantIdentities(meeting.roomId);
  if (liveIdentities === null) {
    return activeRecords;
  }

  const liveSet = new Set(liveIdentities);
  const now = Date.now();
  const staleIds = [];
  const stillActive = [];

  for (const record of activeRecords) {
    const userId = record.user?._id?.toString() || record.user?.toString();
    const ageMs = now - new Date(record.joinedAt).getTime();

    if (!liveSet.has(userId) && ageMs > STALE_JOIN_GRACE_MS) {
      staleIds.push(record._id);
    } else {
      stillActive.push(record);
    }
  }

  if (staleIds.length > 0) {
    await Participant.updateMany(
      { _id: { $in: staleIds }, status: 'joined' },
      { $set: { status: 'left', leftAt: new Date() } }
    );
  }

  return stillActive;
};

export const serializeMeeting = (meeting, activeParticipants = [], currentUserId = null) => {
  const hostId = meeting.host?._id?.toString() || meeting.host?.toString();
  const activeUsers = activeParticipants.map((record) => ({
    id: record.user?._id?.toString() || record.user?.toString(),
    name: record.user?.name || 'Participant',
    joinedAt: record.joinedAt,
  }));

  const uniqueActiveUserIds = new Set(activeUsers.map((p) => p.id));

  return {
    id: meeting._id.toString(),
    roomId: meeting.roomId,
    title: meeting.title || 'GP-MEET Meeting',
    status: meeting.status,
    host: meeting.host?._id
      ? {
          id: hostId,
          name: meeting.host.name,
          email: meeting.host.email,
        }
      : { id: hostId },
    isHost: currentUserId ? hostId === currentUserId.toString() : false,
    participants: (meeting.participants || []).map((p) =>
      p?._id
        ? { id: p._id.toString(), name: p.name }
        : { id: p.toString() }
    ),
    activeParticipants: activeUsers,
    activeParticipantCount: uniqueActiveUserIds.size,
    maxParticipants: MAX_MEETING_PARTICIPANTS,
    isFull:
      currentUserId && uniqueActiveUserIds.has(currentUserId.toString())
        ? false
        : uniqueActiveUserIds.size >= MAX_MEETING_PARTICIPANTS,
    startedAt: meeting.startedAt,
    endedAt: meeting.endedAt,
    createdAt: meeting.createdAt,
  };
};

export const ensureUserCanJoinMeeting = async (meeting, userId) => {
  if (meeting.status === 'cancelled') {
    throw new ApiError(410, 'This meeting has been cancelled by the host.', 'MEETING_CANCELLED');
  }
  if (meeting.status === 'ended') {
    throw new ApiError(410, 'This meeting has already ended.', 'MEETING_ENDED');
  }

  const activeRecords = await reconcileAndGetActiveParticipants(meeting);
  const uid = userId.toString();

  const existingRecord = activeRecords.find((record) => {
    const recordUserId = record.user?._id?.toString() || record.user?.toString();
    return recordUserId === uid;
  });

  if (existingRecord) {
    return { activeRecords, alreadyJoined: true, existingRecord };
  }

  const uniqueActiveUserIds = new Set(
    activeRecords.map((record) => record.user?._id?.toString() || record.user?.toString())
  );

  if (uniqueActiveUserIds.size >= MAX_MEETING_PARTICIPANTS) {
    throw new ApiError(
      403,
      'This meeting is full. GP-MEET supports up to 2 participants per room.',
      'MEETING_FULL'
    );
  }

  return { activeRecords, alreadyJoined: false, existingRecord: null };
};

export const userHasMeetingAccess = (meeting, userId) => {
  const uid = userId.toString();
  const hostId = meeting.host?._id?.toString() || meeting.host?.toString();
  if (hostId === uid) return true;
  return (meeting.participants || []).some((p) => (p?._id?.toString() || p?.toString()) === uid);
};
