const express = require('express');
const teamController = require('../controllers/team.controller');
const { authenticate } = require('../middleware/auth');
const authorize = require('../middleware/authorize');
const validate = require('../middleware/validate');
const {
  createTeamSchema,
  updateTeamSchema,
  teamIdParamSchema
} = require('../validators/team.validator');

const router = express.Router();

router.use(authenticate);

router.get('/', teamController.listTeams);
router.post('/', authorize('admin'), validate(createTeamSchema), teamController.createTeam);
router.patch('/:id', authorize('admin'), validate(updateTeamSchema), teamController.updateTeam);
router.delete('/:id', authorize('admin'), validate(teamIdParamSchema), teamController.deleteTeam);

module.exports = router;
