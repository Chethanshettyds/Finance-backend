const { Transaction } = require('../models/Transaction');

/**
 * Returns total income, total expenses, and net balance.
 */
const getSummary = async (dateFilter = {}) => {
  const match = { isDeleted: false, ...dateFilter };

  const result = await Transaction.aggregate([
    { $match: match },
    {
      $group: {
        _id: '$type',
        total: { $sum: '$amount' },
        count: { $sum: 1 },
      },
    },
  ]);

  const income  = result.find((r) => r._id === 'income')  || { total: 0, count: 0 };
  const expense = result.find((r) => r._id === 'expense') || { total: 0, count: 0 };
  return {
    totalIncome:   parseFloat(income.total.toFixed(2)),
    totalExpenses: parseFloat(expense.total.toFixed(2)),
    netBalance:    parseFloat((income.total - expense.total).toFixed(2)),
    incomeCount:   income.count,
    expenseCount:  expense.count,
    totalCount:    income.count + expense.count,
  };
};

/**
 * Returns totals grouped by category for both income and expense.
 */
const getCategoryBreakdown = async (dateFilter = {}) => {
  const match = { isDeleted: false, ...dateFilter };

  const result = await Transaction.aggregate([
    { $match: match },
    {
      $group: {
        _id: { type: '$type', category: '$category' },
        total: { $sum: '$amount' },
        count: { $sum: 1 },
        avgAmount: { $avg: '$amount' },
      },
    },
    { $sort: { total: -1 } },
  ]);

  const breakdown = { income: [], expense: [] };
  result.forEach(({ _id, total, count, avgAmount }) => {
    breakdown[_id.type].push({
      category: _id.category,
      total: parseFloat(total.toFixed(2)),
      count,
      avgAmount: parseFloat(avgAmount.toFixed(2)),
    });
  });

  return breakdown;
};

/**
 * Returns monthly totals for income and expenses over the past N months.
 */
const getMonthlyTrends = async (months = 12) => {
  const startDate = new Date();
  startDate.setMonth(startDate.getMonth() - months + 1);
  startDate.setDate(1);
  startDate.setHours(0, 0, 0, 0);

  const result = await Transaction.aggregate([
    {
      $match: {
        isDeleted: false,
        date: { $gte: startDate },
      },
    },
    {
      $group: {
        _id: {
          year:  { $year: '$date' },
          month: { $month: '$date' },
          type:  '$type',
        },
        total: { $sum: '$amount' },
        count: { $sum: 1 },
      },
    },
    { $sort: { '_id.year': 1, '_id.month': 1 } },
  ]);

  // Build a clean map: { "2024-01": { income: 0, expense: 0 } }
  const trendMap = {};
  result.forEach(({ _id, total }) => {
    const key = `${_id.year}-${String(_id.month).padStart(2, '0')}`;
    if (!trendMap[key]) trendMap[key] = { month: key, income: 0, expense: 0 };
    trendMap[key][_id.type] = parseFloat(total.toFixed(2));
  });

  return Object.values(trendMap).map((m) => ({
    ...m,
    netBalance: parseFloat((m.income - m.expense).toFixed(2)),
  }));
};

/**
 * Returns weekly totals for the past N weeks.
 */
const getWeeklyTrends = async (weeks = 8) => {
  const startDate = new Date();
  startDate.setDate(startDate.getDate() - weeks * 7);

  const result = await Transaction.aggregate([
    {
      $match: { isDeleted: false, date: { $gte: startDate } },
    },
    {
      $group: {
        _id: {
          week: { $week: '$date' },
          year: { $year: '$date' },
          type: '$type',
        },
        total: { $sum: '$amount' },
        count: { $sum: 1 },
      },
    },
    { $sort: { '_id.year': 1, '_id.week': 1 } },
  ]);

  const weekMap = {};
  result.forEach(({ _id, total, count }) => {
    const key = `${_id.year}-W${String(_id.week).padStart(2, '0')}`;
    if (!weekMap[key]) weekMap[key] = { week: key, income: 0, expense: 0, count: 0 };
    weekMap[key][_id.type] = parseFloat(total.toFixed(2));
    weekMap[key].count += count;
  });

  return Object.values(weekMap);
};

/**
 * Returns the N most recent transactions.
 */
const getRecentActivity = async (limit = 10) => {
  return Transaction.find({ isDeleted: false })
    .sort('-date -createdAt')
    .limit(limit)
    .populate('createdBy', 'name email');
};

module.exports = {
  getSummary,
  getCategoryBreakdown,
  getMonthlyTrends,
  getWeeklyTrends,
  getRecentActivity,
};