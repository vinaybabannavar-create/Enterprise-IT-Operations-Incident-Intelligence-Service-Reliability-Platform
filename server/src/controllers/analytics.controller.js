const asyncHandler = require('../utils/asyncHandler');
const analyticsService = require('../services/analytics.service');

const getAnalyticsSummary = asyncHandler(async (_req, res) => {
  const summary = await analyticsService.getAnalyticsSummary();
  res.status(200).json({ summary });
});

module.exports = { getAnalyticsSummary };
