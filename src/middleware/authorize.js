const AppError = require('../utils/AppError');

// Role hierarchy: admin > analyst > viewer
const ROLE_LEVELS = { viewer: 1, analyst: 2, admin: 3 };

/**
 * Restrict access to specific roles
 * Usage: authorize('admin') or authorize('admin', 'analyst')
 */
const authorize = (...roles) => {
  return (req, res, next) => {
    if (!req.user) {
      return next(new AppError('Authentication required.', 401));
    }
    if (!roles.includes(req.user.role)) {
      return next(
        new AppError(
          `Access denied. Required role: [${roles.join(' or ')}]. Your role: ${req.user.role}`,
          403
        )
      );
    }
    next();
  };
};

/**
 * Restrict access to users with at least a minimum role level
 * Usage: authorizeLevel('analyst') — allows analyst and admin
 */
const authorizeLevel = (minRole) => {
  return (req, res, next) => {
    if (!req.user) return next(new AppError('Authentication required.', 401));
    const userLevel = ROLE_LEVELS[req.user.role] || 0;
    const requiredLevel = ROLE_LEVELS[minRole] || 99;
    if (userLevel < requiredLevel) {
      return next(
        new AppError(`Access denied. Minimum required role: ${minRole}.`, 403)
      );
    }
    next();
  };
};

module.exports = { authorize, authorizeLevel };