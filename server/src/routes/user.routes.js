const express = require('express');
const userController = require('../controllers/user.controller');
const { authenticate } = require('../middleware/auth');
const authorize = require('../middleware/authorize');
const validate = require('../middleware/validate');
const { createUserSchema, updateUserSchema } = require('../validators/user.validator');

const router = express.Router();

router.use(authenticate);

router.get('/assignees', authorize('admin', 'engineer'), userController.listAssignees);
router.get('/', authorize('admin'), userController.listUsers);
router.post('/', authorize('admin'), validate(createUserSchema), userController.createUser);
router.patch('/:id', authorize('admin'), validate(updateUserSchema), userController.updateUser);

module.exports = router;
