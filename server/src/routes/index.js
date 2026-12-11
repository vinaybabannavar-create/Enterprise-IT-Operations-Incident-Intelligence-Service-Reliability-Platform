const express = require('express');
const mongoose = require('mongoose');
const authRoutes = require('./auth.routes');
const userRoutes = require('./user.routes');
const teamRoutes = require('./team.routes');
const serviceRoutes = require('./service.routes');
const incidentRoutes = require('./incident.routes');
const analyticsRoutes = require('./analytics.routes');
const demoRoutes = require('./demo.routes');

const router = express.Router();

router.get('/health', (_req, res) => {
  const dbReady = mongoose.connection.readyState === 1 ? 'connected' : 'disconnected';
  res.status(200).json({ status: 'ok', db: dbReady });
});

router.use('/auth', authRoutes);
router.use('/users', userRoutes);
router.use('/teams', teamRoutes);
router.use('/services', serviceRoutes);
router.use('/incidents', incidentRoutes);
router.use('/analytics', analyticsRoutes);
router.use('/demo', demoRoutes);

module.exports = router;
