const crypto = require('crypto');
const { promisify } = require('util');

'use strict';

const scryptAsync = promisify(crypto.scrypt);

const DEFAULT_SALT_BYTES = 16;
const DEFAULT_KEY_LEN = 64;

/**
 * Hash a password using Node's built-in scrypt.
 * Returns a string "<salt>:<derivedKeyHex>" suitable for storage.
 *
 * @param {string} password
 * @param {object} [opts]
 * @param {number} [opts.saltBytes=16]
 * @param {number} [opts.keyLen=64]
 * @returns {Promise<string>}
 */
async function hashPassword(password, opts = {}) {
    const saltBytes = opts.saltBytes || DEFAULT_SALT_BYTES;
    const keyLen = opts.keyLen || DEFAULT_KEY_LEN;

    if (typeof password !== 'string' || !password.length) {
        throw new TypeError('password must be a non-empty string');
    }

    const salt = crypto.randomBytes(saltBytes).toString('hex');
    const derivedKey = await scryptAsync(password, salt, keyLen);
    return `${salt}:${derivedKey.toString('hex')}`;
}

/**
 * Verify a password against a stored hash produced by hashPassword.
 *
 * @param {string} password
 * @param {string} stored - format "<salt>:<derivedKeyHex>"
 * @returns {Promise<boolean>}
 */
async function verifyPassword(password, stored) {
    if (typeof password !== 'string' || !password.length) return false;
    if (typeof stored !== 'string') return false;

    const parts = stored.split(':');
    if (parts.length !== 2) return false;

    const [salt, keyHex] = parts;
    if (!salt || !keyHex) return false;

    const keyLen = keyHex.length / 2;
    try {
        const derivedKey = await scryptAsync(password, salt, keyLen);
        const originalKey = Buffer.from(keyHex, 'hex');
        if (originalKey.length !== derivedKey.length) return false;
        return crypto.timingSafeEqual(originalKey, derivedKey);
    } catch (err) {
        return false;
    }
}

module.exports = {
    hashPassword,
    verifyPassword,
};