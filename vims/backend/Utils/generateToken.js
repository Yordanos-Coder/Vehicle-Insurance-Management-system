import jwt from 'jsonwebtoken';

/**
 * generateToken.js
 * Utility to create JWTs for users or arbitrary payloads.
 *
 * Usage:
 *   import generateToken from './generateToken.js';
 *   const token = generateToken({ id: user._id, email: user.email }, '7d');
 *
 * Requires:
 *   npm install jsonwebtoken
 *   and set process.env.JWT_SECRET in production.
 */

export default function generateToken(payload = {}, expiresIn = '30d') {
  const secret = process.env.JWT_SECRET || 'dev-secret-change-me';
  if (!secret) throw new Error('JWT secret is not defined (process.env.JWT_SECRET)');
  const body =
    typeof payload === 'string' || typeof payload === 'number' ? { id: payload } : { ...payload };

  return jwt.sign(body, secret, { expiresIn });
}