import { AccessToken, RoomServiceClient } from 'livekit-server-sdk';
import { env, isLiveKitConfigured } from '../config/env.js';
import { ApiError } from '../utils/apiError.js';

const getHttpLiveKitUrl = () => {
  if (!env.livekitUrl) return '';
  return env.livekitUrl
    .replace(/^wss:\/\//i, 'https://')
    .replace(/^ws:\/\//i, 'http://');
};

let roomServiceClient = null;

const getRoomServiceClient = () => {
  if (!isLiveKitConfigured()) {
    return null;
  }
  if (!roomServiceClient) {
    roomServiceClient = new RoomServiceClient(
      getHttpLiveKitUrl(),
      env.livekitApiKey,
      env.livekitApiSecret
    );
  }
  return roomServiceClient;
};

export const ensureLiveKitConfigured = () => {
  if (!isLiveKitConfigured()) {
    throw new ApiError(
      503,
      'Video service is not configured on the server. Please set LIVEKIT_URL, LIVEKIT_API_KEY, and LIVEKIT_API_SECRET.',
      'LIVEKIT_NOT_CONFIGURED'
    );
  }
};

export const generateLiveKitToken = async ({ roomId, user }) => {
  ensureLiveKitConfigured();

  const token = new AccessToken(env.livekitApiKey, env.livekitApiSecret, {
    identity: user._id.toString(),
    name: user.name,
    ttl: '2h',
  });

  token.addGrant({
    room: roomId,
    roomJoin: true,
    canPublish: true,
    canSubscribe: true,
    canPublishData: true,
  });

  return {
    token: await token.toJwt(),
    url: env.livekitUrl,
  };
};

// Returns active participant identity strings currently connected in LiveKit, or null if unavailable.
export const listLiveKitParticipantIdentities = async (roomId) => {
  const client = getRoomServiceClient();
  if (!client) return null;

  try {
    const participants = await client.listParticipants(roomId);
    return participants.map((p) => p.identity);
  } catch (err) {
    // LiveKit throws not found when the room has not been created yet or is empty
    const message = String(err?.message || '').toLowerCase();
    if (err?.status === 404 || message.includes('not found') || message.includes('does not exist')) {
      return [];
    }
    console.warn(`LiveKit listParticipants failed for room ${roomId}:`, err.message);
    return null;
  }
};

export const closeLiveKitRoom = async (roomId) => {
  const client = getRoomServiceClient();
  if (!client) return;

  try {
    await client.deleteRoom(roomId);
  } catch (err) {
    const message = String(err?.message || '').toLowerCase();
    if (err?.status === 404 || message.includes('not found') || message.includes('does not exist')) {
      return;
    }
    console.warn(`LiveKit deleteRoom failed for room ${roomId}:`, err.message);
  }
};
