const asyncHandler = require('../utils/asyncHandler');
const userService = require('../services/user.service');

const listUsers = asyncHandler(async (_req, res) => {
  const users = await userService.listUsers();
  res.status(200).json({ users });
});

const listAssignees = asyncHandler(async (_req, res) => {
  const assignees = await userService.listAssignees();
  res.status(200).json({ assignees });
});

const createUser = asyncHandler(async (req, res) => {
  const user = await userService.createUser(req.body);
  res.status(201).json({ user });
});

const updateUser = asyncHandler(async (req, res) => {
  const user = await userService.updateUser(req.params.id, req.body, req.user._id.toString());
  res.status(200).json({ user });
});

module.exports = {
  listUsers,
  listAssignees,
  createUser,
  updateUser
};
