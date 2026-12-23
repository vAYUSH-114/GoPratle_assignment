const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const normalizeEmail = (email) =>
  typeof email === 'string' ? email.trim().toLowerCase() : '';

export const isValidEmail = (email) => EMAIL_REGEX.test(normalizeEmail(email));

export const validateRegisterInput = ({ name, email, password, confirmPassword }) => {
  const errors = {};
  const trimmedName = typeof name === 'string' ? name.trim() : '';
  const normalizedEmail = normalizeEmail(email);

  if (!trimmedName || trimmedName.length < 2) {
    errors.name = 'Full name must be at least 2 characters.';
  } else if (trimmedName.length > 80) {
    errors.name = 'Full name cannot exceed 80 characters.';
  }

  if (!normalizedEmail || !isValidEmail(normalizedEmail)) {
    errors.email = 'Please enter a valid email address.';
  }

  if (typeof password !== 'string' || password.length < 6) {
    errors.password = 'Password must be at least 6 characters.';
  } else if (password.length > 128) {
    errors.password = 'Password cannot exceed 128 characters.';
  }

  if (confirmPassword !== undefined && password !== confirmPassword) {
    errors.confirmPassword = 'Passwords do not match.';
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
    data: { name: trimmedName, email: normalizedEmail, password },
  };
};

export const validateLoginInput = ({ email, password }) => {
  const errors = {};
  const normalizedEmail = normalizeEmail(email);

  if (!normalizedEmail || !isValidEmail(normalizedEmail)) {
    errors.email = 'Please enter a valid email address.';
  }

  if (typeof password !== 'string' || !password.length) {
    errors.password = 'Password is required.';
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
    data: { email: normalizedEmail, password },
  };
};

export const validateMessageInput = ({ content }) => {
  const trimmed = typeof content === 'string' ? content.trim() : '';
  if (!trimmed) {
    return { isValid: false, error: 'Message cannot be empty.' };
  }
  if (trimmed.length > 1000) {
    return { isValid: false, error: 'Message cannot exceed 1000 characters.' };
  }
  return { isValid: true, content: trimmed };
};
