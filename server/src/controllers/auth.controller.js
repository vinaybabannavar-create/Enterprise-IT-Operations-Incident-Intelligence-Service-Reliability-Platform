const asyncHandler = require('../utils/asyncHandler');
const authService = require('../services/auth.service');
const { AUTH_COOKIE_NAME } = require('../middleware/auth');

const signup = asyncHandler(async (req, res) => {
  const { user, token } = await authService.signup(req.body);
  res.cookie(AUTH_COOKIE_NAME, token, authService.getAuthCookieOptions());
  res.status(201).json({ user });
});

const login = asyncHandler(async (req, res) => {
  const { user, token } = await authService.login(req.body);
  res.cookie(AUTH_COOKIE_NAME, token, authService.getAuthCookieOptions());
  res.status(200).json({ user });
});

const logout = asyncHandler(async (_req, res) => {
  res.clearCookie(AUTH_COOKIE_NAME, { path: '/' });
  res.status(200).json({ message: 'Logged out' });
});

const me = asyncHandler(async (req, res) => {
  res.status(200).json({ user: req.user.toJSON() });
});

module.exports = { signup, login, logout, me };
