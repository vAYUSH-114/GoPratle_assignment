export const sendSuccess = (res, statusCode, message, data = null) => {
  const payload = {
    success: true,
    message,
  };
  if (data !== null) {
    payload.data = data;
  }
  return res.status(statusCode).json(payload);
};

export const sendError = (res, statusCode, message, code = 'ERROR', details = null) => {
  const payload = {
    success: false,
    message,
    code,
  };
  if (details !== null) {
    payload.details = details;
  }
  return res.status(statusCode).json(payload);
};
