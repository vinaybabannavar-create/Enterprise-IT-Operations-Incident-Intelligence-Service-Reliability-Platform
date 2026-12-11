const bcrypt = require('bcryptjs');
const User = require('../models/User');
const AppError = require('../utils/AppError');

const SALT_ROUNDS = 10;

/**
 * Lists all users for admin management, ordered newest first.
 * @returns {Promise<object[]>}
 */
async function listUsers() {
  const users = await User.find().sort({ createdAt: -1 });
  return users.map((u) => u.toJSON());
}

/**
 * Lists active users eligible for incident assignment (`admin` and `engineer`),
 * returning only `id` and `name`.
 * @returns {Promise<Array<{ id: string, name: string }>>}
 */
async function listAssignees() {
  const users = await User.find({
    isActive: true,
    role: { $in: ['admin', 'engineer'] }
  })
    .select('_id name')
    .sort({ name: 1 });

  return users.map((u) => ({
    id: u._id.toString(),
    name: u.name
  }));
}

/**
 * Creates a new user with an explicit role (admin-only operation).
 * @param {{ name: string, email: string, password: string, role?: string, teamId?: string|null }} input
 * @returns {Promise<object>}
 */
async function createUser({ name, email, password, role = 'viewer', teamId = null }) {
  const existing = await User.findOne({ email });
  if (existing) {
    throw new AppError(409, 'EMAIL_IN_USE', 'An account with this email already exists');
  }

  const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);
  const user = await User.create({
    name,
    email,
    passwordHash,
    role,
    teamId
  });

  return user.toJSON();
}

/**
 * Updates a user's name, role, team assignment, or active status (admin-only).
 * Prevents an admin from deactivating or demoting their own account.
 * @param {string} targetUserId
 * @param {{ name?: string, role?: string, teamId?: string|null, isActive?: boolean }} updates
 * @param {string} actorUserId
 * @returns {Promise<object>}
 */
async function updateUser(targetUserId, updates, actorUserId) {
  if (targetUserId === actorUserId) {
    if (updates.isActive === false) {
      throw new AppError(400, 'SELF_DEACTIVATE', 'You cannot deactivate your own account');
    }
    if (updates.role && updates.role !== 'admin') {
      throw new AppError(400, 'SELF_DEMOTE', 'You cannot remove your own admin role');
    }
  }

  const user = await User.findByIdAndUpdate(
    targetUserId,
    { $set: updates },
    { new: true, runValidators: true }
  );

  if (!user) {
    throw new AppError(404, 'USER_NOT_FOUND', 'User not found');
  }

  return user.toJSON();
}

module.exports = {
  listUsers,
  listAssignees,
  createUser,
  updateUser
};
