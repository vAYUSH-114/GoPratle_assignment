import crypto from 'crypto';

// Generates a readable, collision-resistant room ID like "abc-defg-hij"
export const generateRoomId = () => {
  const raw = crypto.randomBytes(8).toString('hex').slice(0, 10);
  return `${raw.slice(0, 3)}-${raw.slice(3, 7)}-${raw.slice(7, 10)}`;
};

export const ROOM_ID_PATTERN = /^[a-z0-9]{3}-[a-z0-9]{4}-[a-z0-9]{3}$/;

export const isValidRoomIdFormat = (roomId) =>
  typeof roomId === 'string' && ROOM_ID_PATTERN.test(roomId.trim().toLowerCase());
