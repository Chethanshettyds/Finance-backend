const express = require('express');
const dashboardController = require('../controllers/dashboardController');
const { protect } = require('../middleware/auth');
const { authorizeLevel } = require('../middleware/authorize');

const router = express.Router();

router.use(protect);

// Full dashboard snapshot — all authenticated users
router.get('/', authorizeLevel('viewer'), dashboardController.getFullDashboard);

// Summary — all authenticated users
router.get('/summary', authorizeLevel('viewer'), dashboardController.getSummary);

// Recent activity — all authenticated users
router.get('/recent', authorizeLevel('viewer'), dashboardController.getRecentActivity);

// Insights — analyst and admin only
router.get('/categories', authorizeLevel('analyst'), dashboardController.getCategoryBreakdown);
router.get('/trends/monthly', authorizeLevel('analyst'), dashboardController.getMonthlyTrends);
router.get('/trends/weekly', authorizeLevel('analyst'), dashboardController.getWeeklyTrends);

module.exports = router;