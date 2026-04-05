const express = require('express');
const { body, param } = require('express-validator');
const transactionController = require('../controllers/transactionController');
const { protect } = require('../middleware/auth');
const { authorize, authorizeLevel } = require('../middleware/authorize');
const validate = require('../middleware/validate');

const router = express.Router();

router.use(protect);

const transactionBodyRules = [
  body('amount').isFloat({ min: 0.01 }).withMessage('Amount must be a positive number'),
  body('type').isIn(['income', 'expense']).withMessage('Type must be income or expense'),
  body('category')
    .isIn(['salary','freelance','investment','business','food','transport',
           'utilities','housing','healthcare','entertainment','education','shopping','other'])
    .withMessage('Invalid category'),
  body('date').optional().isISO8601().withMessage('Date must be a valid ISO date'),
  body('description').optional().trim().isLength({ max: 500 }),
];

// Public meta endpoint (all authenticated users)
router.get('/meta', transactionController.getMeta);

// Read: viewer, analyst, admin
router.get('/', authorizeLevel('viewer'), transactionController.getAllTransactions);
router.get(
  '/:id',
  authorizeLevel('viewer'),
  param('id').isMongoId().withMessage('Invalid transaction ID'),
  validate,
  transactionController.getTransaction
);

// Write: admin only
router.post('/', authorize('admin'), transactionBodyRules, validate, transactionController.createTransaction);

router.patch(
  '/:id',
  authorize('admin'),
  [
    param('id').isMongoId().withMessage('Invalid transaction ID'),
    body('amount').optional().isFloat({ min: 0.01 }),
    body('type').optional().isIn(['income', 'expense']),
    body('category').optional().isIn(['salary','freelance','investment','business','food',
      'transport','utilities','housing','healthcare','entertainment','education','shopping','other']),
    body('date').optional().isISO8601(),
    body('description').optional().trim().isLength({ max: 500 }),
  ],
  validate,
  transactionController.updateTransaction
);

router.delete(
  '/:id',
  authorize('admin'),
  param('id').isMongoId().withMessage('Invalid transaction ID'),
  validate,
  transactionController.deleteTransaction
);

module.exports = router;