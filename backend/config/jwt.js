/**
 * Centralized JWT Secret Provider for Nearby Hyperlocal Platform
 * Strictly validates that JWT_SECRET is loaded from process.env.
 * Throws a fatal error if the secret is missing.
 */
export const getJwtSecret = () => {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error('FATAL: JWT_SECRET environment variable is missing.');
  }
  return secret;
};

export default getJwtSecret;
