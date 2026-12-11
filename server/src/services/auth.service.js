const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { env } = require('../config/env');
const User = require('../models/User');
const AppError = require('../utils/AppError');

const SALT_ROUNDS = 10;

/**
 * Signs a JWT token containing the user's id and role.
 * @param {import('mongoose').Document & { _id: any, role: string }} user
 * @returns {string}
 */
function signAuthToken(user) {
  return jwt.sign(
    { sub: user._id.toString(), role: user.role },
    env.JWT_SECRET,
    { expiresIn: env.JWT_EXPIRES_IN }
  );
}

/**
 * Returns cookie options for the httpOnly JWT session cookie.
 * @returns {import('express').CookieOptions}
 */
function getAuthCookieOptions() {
  return {
    httpOnly: true,
    sameSite: 'lax',
    secure: env.COOKIE_SECURE,
    path: '/',
    maxAge: 7 * 24 * 60 * 60 * 1000
  };
}

/**
 * Registers a new user via public sign-up.
 * Public sign-up always creates a `viewer` account.
 * @param {{ name: string, email: string, password: string }} input
 * @returns {Promise<{ user: object, token: string }>}
 */
async function signup({ name, email, password }) {
  const existing = await User.findOne({ email });
  if (existing) {
    throw new AppError(409, 'EMAIL_IN_USE', 'An account with this email already exists');
  }

  const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);
  const user = await User.create({
    name,
    email,
    passwordHash,
    role: 'viewer'
  });

  const token = signAuthToken(user);
  return { user: user.toJSON(), token };
}

/**
 * Authenticates an existing user with email and password.
 * @param {{ email: string, password: string }} input
 * @returns {Promise<{ user: object, token: string }>}
 */
async function login({ email, password }) {
  const user = await User.findOne({ email }).select('+passwordHash');
  if (!user) {
    throw new AppError(401, 'INVALID_CREDENTIALS', 'Invalid email or password');
  }

  if (!user.isActive) {
    throw new AppError(403, 'ACCOUNT_DISABLED', 'Your account has been disabled');
  }

  const matches = await bcrypt.compare(password, user.passwordHash);
  if (!matches) {
    throw new AppError(401, 'INVALID_CREDENTIALS', 'Invalid email or password');
  }

  const token = signAuthToken(user);
  return { user: user.toJSON(), token };
}

module.exports = {
  signup,
  login,
  signAuthToken,
  getAuthCookieOptions
};
