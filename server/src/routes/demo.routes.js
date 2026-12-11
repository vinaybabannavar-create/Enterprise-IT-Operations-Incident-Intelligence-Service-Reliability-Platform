const express = require('express');
const demoController = require('../controllers/demo.controller');
const { authenticate } = require('../middleware/auth');
const authorize = require('../middleware/authorize');

const router = express.Router();

// Public health endpoint monitored by OpsPilot in demos
router.get('/target', demoController.targetHealth);

router.get('/status', authenticate, demoController.getStatus);
router.post('/break', authenticate, authorize('admin'), demoController.breakTarget);
router.post('/restore', authenticate, authorize('admin'), demoController.restoreTarget);
router.post('/run-monitor', authenticate, authorize('admin'), demoController.triggerMonitorCheck);

module.exports = router;
