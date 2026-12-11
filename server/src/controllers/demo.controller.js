const asyncHandler = require('../utils/asyncHandler');
const demoService = require('../services/demo.service');
const monitorJob = require('../jobs/monitor.job');

const targetHealth = asyncHandler(async (_req, res) => {
  const status = demoService.getDemoStatus();
  if (status.broken) {
    return res.status(503).json({
      status: 'down',
      broken: true,
      updatedAt: status.updatedAt
    });
  }
  return res.status(200).json({
    status: 'healthy',
    broken: false,
    updatedAt: status.updatedAt
  });
});

const getStatus = asyncHandler(async (_req, res) => {
  res.status(200).json(demoService.getDemoStatus());
});

const breakTarget = asyncHandler(async (_req, res) => {
  res.status(200).json(demoService.setDemoBroken(true));
});

const restoreTarget = asyncHandler(async (_req, res) => {
  res.status(200).json(demoService.setDemoBroken(false));
});

const triggerMonitorCheck = asyncHandler(async (_req, res) => {
  const result = await monitorJob.runMonitorCycle();
  res.status(200).json(result);
});

module.exports = {
  targetHealth,
  getStatus,
  breakTarget,
  restoreTarget,
  triggerMonitorCheck
};
