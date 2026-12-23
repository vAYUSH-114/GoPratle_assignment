export const getErrorMessage = (error, fallback = 'Something went wrong. Please try again.') => {
  if (!error) return fallback;

  if (error.response?.data?.message) {
    return error.response.data.message;
  }

  if (error.code === 'ECONNABORTED') {
    return 'The request timed out. Please check your internet connection and try again.';
  }

  if (!error.response && error.message === 'Network Error') {
    return 'Unable to reach the server. Please make sure the backend API is running and check your connection.';
  }

  return error.message || fallback;
};

export const getErrorCode = (error) => error?.response?.data?.code || null;

export const getFieldErrors = (error) => error?.response?.data?.details || {};

export const getMediaPermissionMessage = (err) => {
  const name = err?.name || '';
  if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
    return 'Camera or microphone permission was denied. Please allow access in your browser settings and retry.';
  }
  if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
    return 'No camera or microphone was detected on this device. You can still join without media.';
  }
  if (name === 'NotReadableError' || name === 'TrackStartError') {
    return 'Your camera or microphone is already in use by another application.';
  }
  if (name === 'OverconstrainedError') {
    return 'Your device does not support the requested video/audio settings.';
  }
  return 'Could not access your camera or microphone. Please check your device permissions.';
};
