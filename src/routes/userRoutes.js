const express = require('express');
const { body, param } = require('express-validator');
const userController = require('../controllers/userController');
const { protect } = require('../middleware/auth');
const { authorize } = require('../middleware/authorize');
const validate = require('../middleware/validate');

const router = express.Router();

// All user management routes require authentication + admin role
router.use(protect, authorize('admin'));

router.get('/roles', userController.getRoles);
router.get('/', userController.getAllUsers);
router.get(
  '/:id',
  param('id').isMongoId().withMessage('Invalid user ID'),
  validate,
  userController.getUser
);

router.patch(
  '/:id',
  [
    param('id').isMongoId().withMessage('Invalid user ID'),
    body('name').optional().trim().isLength({ min: 2, max: 100 }),
    body('role').optional().isIn(['viewer', 'analyst', 'admin']).withMessage('Invalid role'),
    body('isActive').optional().isBoolean().withMessage('isActive must be a boolean'),
  ],
  validate,
  userController.updateUser
);

router.delete(
  '/:id',
  param('id').isMongoId().withMessage('Invalid user ID'),
  validate,
  userController.deleteUser
);

module.exports = router;