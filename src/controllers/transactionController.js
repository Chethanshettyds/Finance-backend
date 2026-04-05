const { Transaction, TYPES, CATEGORIES } = require('../models/Transaction');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const APIFeatures = require('../utils/apiFeatures');

// GET /api/transactions  [viewer+]
exports.getAllTransactions = asyncHandler(async (req, res) => {
  const baseQuery = Transaction.find().populate('createdBy', 'name email role');

  const features = new APIFeatures(baseQuery, req.query)
    .filter()
    .search()
    .sort()
    .paginate();

  const [transactions, total] = await Promise.all([
    features.query,
    Transaction.countDocuments(buildFilterFromQuery(req.query)),
  ]);

  res.status(200).json({
    status: 'success',
    results: transactions.length,
    total,
    page: features.page,
    limit: features.limit,
    totalPages: Math.ceil(total / features.limit),
    data: { transactions },
  });
});

// GET /api/transactions/:id  [viewer+]
exports.getTransaction = asyncHandler(async (req, res, next) => {
  const transaction = await Transaction.findById(req.params.id).populate(
    'createdBy', 'name email role'
  );
  if (!transaction) return next(new AppError('No transaction found with that ID.', 404));
  res.status(200).json({ status: 'success', data: { transaction } });
});

// POST /api/transactions  [admin only]
exports.createTransaction = asyncHandler(async (req, res) => {
  const { amount, type, category, date, description } = req.body;
  const transaction = await Transaction.create({
    amount,
    type,
    category,
    date,
    description,
    createdBy: req.user._id,
  });
  res.status(201).json({ status: 'success', data: { transaction } });
});

// PATCH /api/transactions/:id  [admin only]
exports.updateTransaction = asyncHandler(async (req, res, next) => {
  const { amount, type, category, date, description } = req.body;
  const updateData = {};
  if (amount !== undefined) updateData.amount = amount;
  if (type !== undefined) updateData.type = type;
  if (category !== undefined) updateData.category = category;
  if (date !== undefined) updateData.date = date;
  if (description !== undefined) updateData.description = description;

  const transaction = await Transaction.findByIdAndUpdate(req.params.id, updateData, {
    new: true,
    runValidators: true,
  });
  if (!transaction) return next(new AppError('No transaction found with that ID.', 404));
  res.status(200).json({ status: 'success', data: { transaction } });
});

// DELETE /api/transactions/:id  [admin only] — soft delete
exports.deleteTransaction = asyncHandler(async (req, res, next) => {
  const transaction = await Transaction.findById(req.params.id);
  if (!transaction) return next(new AppError('No transaction found with that ID.', 404));

  transaction.isDeleted = true;
  transaction.deletedAt = new Date();
  await transaction.save({ validateBeforeSave: false });

  res.status(200).json({
    status: 'success',
    message: 'Transaction soft-deleted successfully.',
    data: null,
  });
});

// GET /api/transactions/meta  [viewer+]
exports.getMeta = asyncHandler(async (req, res) => {
  res.status(200).json({
    status: 'success',
    data: { types: TYPES, categories: CATEGORIES },
  });
});

// Helper: rebuild filter object from query params for counting
function buildFilterFromQuery(query) {
  const filter = { isDeleted: false };
  if (query.type) filter.type = query.type;
  if (query.category) filter.category = query.category;
  if (query.startDate || query.endDate) {
    filter.date = {};
    if (query.startDate) filter.date.$gte = new Date(query.startDate);
    if (query.endDate) filter.date.$lte = new Date(query.endDate);
  }
  if (query.minAmount || query.maxAmount) {
    filter.amount = {};
    if (query.minAmount) filter.amount.$gte = Number(query.minAmount);
    if (query.maxAmount) filter.amount.$lte = Number(query.maxAmount);
  }
  if (query.search) filter.description = { $regex: query.search, $options: 'i' };
  return filter;
}