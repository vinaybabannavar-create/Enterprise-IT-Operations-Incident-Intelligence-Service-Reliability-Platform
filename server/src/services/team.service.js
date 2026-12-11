const Team = require('../models/Team');
const User = require('../models/User');
const Service = require('../models/Service');
const AppError = require('../utils/AppError');

/**
 * Ensures the nominated team lead exists and is active.
 * @param {string} leadUserId
 */
async function ensureValidLead(leadUserId) {
  const user = await User.findById(leadUserId);
  if (!user || !user.isActive) {
    throw new AppError(400, 'INVALID_TEAM_LEAD', 'Team lead must be an active user');
  }
}

/**
 * Lists all teams with populated team lead name.
 * @returns {Promise<object[]>}
 */
async function listTeams() {
  const teams = await Team.find()
    .populate('leadUserId', 'name role')
    .sort({ name: 1 });
  return teams.map((t) => t.toJSON());
}

/**
 * Creates a new team.
 * @param {{ name: string, description?: string, leadUserId: string }} input
 * @returns {Promise<object>}
 */
async function createTeam({ name, description = '', leadUserId }) {
  await ensureValidLead(leadUserId);

  const existing = await Team.findOne({ name });
  if (existing) {
    throw new AppError(409, 'TEAM_EXISTS', 'A team with this name already exists');
  }

  const team = await Team.create({ name, description, leadUserId });
  await team.populate('leadUserId', 'name role');
  return team.toJSON();
}

/**
 * Updates an existing team.
 * @param {string} teamId
 * @param {{ name?: string, description?: string, leadUserId?: string }} updates
 * @returns {Promise<object>}
 */
async function updateTeam(teamId, updates) {
  if (updates.leadUserId) {
    await ensureValidLead(updates.leadUserId);
  }

  const team = await Team.findByIdAndUpdate(
    teamId,
    { $set: updates },
    { new: true, runValidators: true }
  ).populate('leadUserId', 'name role');

  if (!team) {
    throw new AppError(404, 'TEAM_NOT_FOUND', 'Team not found');
  }

  return team.toJSON();
}

/**
 * Deletes a team if no services reference it as their owner.
 * Clears `teamId` on any users previously assigned to this team.
 * @param {string} teamId
 * @returns {Promise<void>}
 */
async function deleteTeam(teamId) {
  const team = await Team.findById(teamId);
  if (!team) {
    throw new AppError(404, 'TEAM_NOT_FOUND', 'Team not found');
  }

  const owningServicesCount = await Service.countDocuments({ ownerTeamId: teamId });
  if (owningServicesCount > 0) {
    throw new AppError(
      409,
      'TEAM_IN_USE',
      'Cannot delete a team that still owns services'
    );
  }

  await Team.deleteOne({ _id: teamId });
  await User.updateMany({ teamId }, { $set: { teamId: null } });
}

module.exports = {
  listTeams,
  createTeam,
  updateTeam,
  deleteTeam
};
