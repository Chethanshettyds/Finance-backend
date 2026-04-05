const { User, ROLES } = require('../models/User');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');

// GET /api/users  [admin only]
exports.getAllUsers = asyncHandler(async (req, res) => {
  const { role, isActive, page = 1, limit = 20 } = req.query;
  const filter = {};
  if (role) filter.role = role;
  if (isActive !== undefined) filter.isActive = isActive === 'true';

  const skip = (Math.max(1, parseInt(page)) - 1) * Math.min(100, parseInt(limit));
  const [users, total] = await Promise.all([
    User.find(filter).skip(skip).limit(parseInt(limit)).sort('-createdAt'),
    User.countDocuments(filter),
  ]);

  res.status(200).json({
    status: 'success',
    results: users.length,
    total,
    page: parseInt(page),
    data: { users },
  });
});

// GET /api/users/:id  [admin only]
exports.getUser = asyncHandler(async (req, res, next) => {
  const user = await User.findById(req.params.id);
  if (!user) return next(new AppError('No user found with that ID.', 404));
  res.status(200).json({ status: 'success', data: { user } });
});

// PATCH /api/users/:id  [admin only]
exports.updateUser = asyncHandler(async (req, res, next) => {
  const { name, role, isActive } = req.body;

  // Prevent updating own role/status via this endpoint
  if (req.params.id === req.user.id) {
    return next(new AppError('Admins cannot modify their own role or status here. Use /auth/me.', 400));
  }

  const updateData = {};
  if (name !== undefined) updateData.name = name;
  if (role !== undefined) updateData.role = role;
  if (isActive !== undefined) updateData.isActive = isActive;

  const user = await User.findByIdAndUpdate(req.params.id, updateData, {
    new: true,
    runValidators: true,
  });
  if (!user) return next(new AppError('No user found with that ID.', 404));

  res.status(200).json({ status: 'success', data: { user } });
});

// DELETE /api/users/:id  [admin only]
exports.deleteUser = asyncHandler(async (req, res, next) => {
  if (req.params.id === req.user.id) {
    return next(new AppError('You cannot delete your own account.', 400));
  }
  const user = await User.findByIdAndDelete(req.params.id);
  if (!user) return next(new AppError('No user found with that ID.', 404));
  res.status(204).json({ status: 'success', data: null });
});

// GET /api/users/roles  [admin only]
exports.getRoles = asyncHandler(async (req, res) => {
  res.status(200).json({
    status: 'success',
    data: {
      roles: ROLES,
      permissions: {
        viewer:  ['read:transactions', 'read:dashboard'],
        analyst: ['read:transactions', 'read:dashboard', 'read:insights'],
        admin:   ['read:transactions', 'write:transactions', 'delete:transactions',
                  'read:dashboard', 'read:insights', 'manage:users'],
      },
    },
  });
});