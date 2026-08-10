import crypto from 'crypto';

/**
 * Generates a cryptographically secure 6-digit numerical OTP.
 */
export const generateSecureOTP = (length: number = 6): string => {
  const min = Math.pow(10, length - 1);
  const max = Math.pow(10, length) - 1;
  return crypto.randomInt(min, max + 1).toString();
};

/**
 * Computes a SHA-256 hash of a string input (e.g. for refresh tokens or reset tokens).
 */
export const hashToken = (token: string): string => {
  return crypto.createHash('sha256').update(token).digest('hex');
};

/**
 * Generates a random hex token string.
 */
export const generateRandomToken = (bytes: number = 32): string => {
  return crypto.randomBytes(bytes).toString('hex');
};
