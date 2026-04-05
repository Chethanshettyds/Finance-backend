const asyncHandler = require('../utils/asyncHandler');
const dashboardService = require('../services/dashboardService');

// GET /api/dashboard/summary  [viewer+]
exports.getSummary = asyncHandler(async (req, res) => {
  const { startDate, endDate } = req.query;
  const dateFilter = {};
  if (startDate || endDate) {
    dateFilter.date = {};
    if (startDate) dateFilter.date.$gte = new Date(startDate);
    if (endDate)   dateFilter.date.$lte = new Date(endDate);
  }

  const summary = await dashboardService.getSummary(dateFilter);
  res.status(200).json({ status: 'success', data: { summary } });
});

// GET /api/dashboard/categories  [analyst+]
exports.getCategoryBreakdown = asyncHandler(async (req, res) => {
  const { startDate, endDate } = req.query;
  const dateFilter = {};
  if (startDate || endDate) {
    dateFilter.date = {};
    if (startDate) dateFilter.date.$gte = new Date(startDate);
    if (endDate)   dateFilter.date.$lte = new Date(endDate);
  }

  const breakdown = await dashboardService.getCategoryBreakdown(dateFilter);
  res.status(200).json({ status: 'success', data: { breakdown } });
});

// GET /api/dashboard/trends/monthly  [analyst+]
exports.getMonthlyTrends = asyncHandler(async (req, res) => {
  const months = Math.min(24, Math.max(1, parseInt(req.query.months) || 12));
  const trends = await dashboardService.getMonthlyTrends(months);
  res.status(200).json({ status: 'success', data: { trends } });
});

// GET /api/dashboard/trends/weekly  [analyst+]
exports.getWeeklyTrends = asyncHandler(async (req, res) => {
  const weeks = Math.min(52, Math.max(1, parseInt(req.query.weeks) || 8));
  const trends = await dashboardService.getWeeklyTrends(weeks);
  res.status(200).json({ status: 'success', data: { trends } });
});

// GET /api/dashboard/recent  [viewer+]
exports.getRecentActivity = asyncHandler(async (req, res) => {
  const limit = Math.min(50, Math.max(1, parseInt(req.query.limit) || 10));
  const activity = await dashboardService.getRecentActivity(limit);
  res.status(200).json({ status: 'success', data: { activity } });
});

// GET /api/dashboard  [viewer+]  — Full dashboard in one request
exports.getFullDashboard = asyncHandler(async (req, res) => {
  const [summary, breakdown, monthlyTrends, recentActivity] = await Promise.all([
    dashboardService.getSummary(),
    dashboardService.getCategoryBreakdown(),
    dashboardService.getMonthlyTrends(6),
    dashboardService.getRecentActivity(5),
  ]);

  res.status(200).json({
    status: 'success',
    data: { summary, breakdown, monthlyTrends, recentActivity },
  });
});