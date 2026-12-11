const asyncHandler = require('../utils/asyncHandler');
const teamService = require('../services/team.service');

const listTeams = asyncHandler(async (_req, res) => {
  const teams = await teamService.listTeams();
  res.status(200).json({ teams });
});

const createTeam = asyncHandler(async (req, res) => {
  const team = await teamService.createTeam(req.body);
  res.status(201).json({ team });
});

const updateTeam = asyncHandler(async (req, res) => {
  const team = await teamService.updateTeam(req.params.id, req.body);
  res.status(200).json({ team });
});

const deleteTeam = asyncHandler(async (req, res) => {
  await teamService.deleteTeam(req.params.id);
  res.status(204).send();
});

module.exports = {
  listTeams,
  createTeam,
  updateTeam,
  deleteTeam
};
