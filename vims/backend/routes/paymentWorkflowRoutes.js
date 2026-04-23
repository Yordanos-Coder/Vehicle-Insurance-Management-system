import express from 'express';
import paymentWorkflowController from '../controllers/paymentWorkflowController.js';
import { protect as authMiddleware } from '../middleware/authMiddleware.js';
import { body, param, validationResult } from 'express-validator';
import PaymentTransaction from '../models/PaymentTransaction.js';

const router = express.Router();
const handleValidationErrors = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      message: 'Validation errors',
      errors: errors.array()
    });
  }
  next();
};
const requireRole = (roles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required'
      });
    }
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: 'Insufficient permissions'
      });
    }
    next();
  };
};
router.post('/contracts/:contractId/set-payment',
  authMiddleware,
  requireRole(['staff', 'admin']),
  [
    param('contractId').isMongoId().withMessage('Invalid contract ID'),
    body('amount').isFloat({ min: 0.01 }).withMessage('Amount must be a positive number'),
    body('currency').optional().isIn(['ETB', 'USD']).withMessage('Currency must be ETB or USD'),
    body('paymentDeadline').optional().isISO8601().withMessage('Invalid payment deadline format'),
    body('notes').optional().isString().trim()
  ],
  handleValidationErrors,
  (req, res) => paymentWorkflowController.setPaymentAmount(req, res)
);
router.post('/transactions/:paymentTransactionId/send-reminder',
  authMiddleware,
  requireRole(['staff', 'admin']),
  [
    param('paymentTransactionId').isMongoId().withMessage('Invalid payment transaction ID')
  ],
  handleValidationErrors,
  async (req, res) => {
    try {
      await paymentWorkflowController.sendPaymentReminder(req.params.paymentTransactionId);
      res.json({
        success: true,
        message: 'Payment reminder sent successfully'
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: 'Failed to send payment reminder',
        error: error.message
      });
    }
  }
);
router.post('/transactions/:paymentTransactionId/initiate',
  authMiddleware,
  requireRole(['customer']),
  [
    param('paymentTransactionId').isMongoId().withMessage('Invalid payment transaction ID')
  ],
  handleValidationErrors,
  (req, res) => paymentWorkflowController.initiatePayment(req, res)
);
router.get('/transactions/:transactionReference/verify',
  authMiddleware,
  [
    param('transactionReference').notEmpty().withMessage('Transaction reference is required')
  ],
  handleValidationErrors,
  (req, res) => paymentWorkflowController.verifyPayment(req, res)
);
router.get('/transactions/:paymentTransactionId',
  authMiddleware,
  [
    param('paymentTransactionId').isMongoId().withMessage('Invalid payment transaction ID')
  ],
  handleValidationErrors,
  (req, res) => paymentWorkflowController.getPaymentTransaction(req, res)
);
router.get('/customer/transactions',
  authMiddleware,
  requireRole(['customer']),
  async (req, res) => {
    try {
      const { page = 1, limit = 10, status } = req.query;
      const customerId = req.user.id;

      const query = { customerId };
      if (status) {
        query.status = status;
      }

      const transactions = await PaymentTransaction.find(query)
        .populate('contractId', 'contractNumber policyType vehicleDetails')
        .sort({ createdAt: -1 })
        .limit(limit * 1)
        .skip((page - 1) * limit);

      const total = await PaymentTransaction.countDocuments(query);

      res.json({
        success: true,
        data: {
          transactions,
          pagination: {
            page: parseInt(page),
            limit: parseInt(limit),
            total,
            pages: Math.ceil(total / limit)
          }
        }
      });

    } catch (error) {
      res.status(500).json({
        success: false,
        message: 'Failed to get payment transactions',
        error: error.message
      });
    }
  }
);
router.get('/staff/transactions',
  authMiddleware,
  requireRole(['staff', 'admin']),
  async (req, res) => {
    try {
      const { page = 1, limit = 10, status, contractId } = req.query;

      const query = {};
      if (status) {
        query.status = status;
      }
      if (contractId) {
        query.contractId = contractId;
      }

      const transactions = await PaymentTransaction.find(query)
        .populate('contractId', 'contractNumber policyType vehicleDetails')
        .populate('customerId', 'fullName email phone')
        .populate('staffId', 'fullName email')
        .sort({ createdAt: -1 })
        .limit(limit * 1)
        .skip((page - 1) * limit);

      const total = await PaymentTransaction.countDocuments(query);

      res.json({
        success: true,
        data: {
          transactions,
          pagination: {
            page: parseInt(page),
            limit: parseInt(limit),
            total,
            pages: Math.ceil(total / limit)
          }
        }
      });

    } catch (error) {
      res.status(500).json({
        success: false,
        message: 'Failed to get payment transactions',
        error: error.message
      });
    }
  }
);
router.get('/stats',
  authMiddleware,
  requireRole(['staff', 'admin']),
  async (req, res) => {
    try {
      const stats = await PaymentTransaction.aggregate([
        {
          $group: {
            _id: '$status',
            count: { $sum: 1 },
            totalAmount: { $sum: '$amount' }
          }
        }
      ]);

      const totalTransactions = await PaymentTransaction.countDocuments();
      const pendingPayments = await PaymentTransaction.countDocuments({ status: 'pending' });
      const completedPayments = await PaymentTransaction.countDocuments({ status: 'completed' });
      const expiredPayments = await PaymentTransaction.countDocuments({
        status: 'pending',
        paymentDeadline: { $lt: new Date() }
      });

      res.json({
        success: true,
        data: {
          totalTransactions,
          pendingPayments,
          completedPayments,
          expiredPayments,
          statusBreakdown: stats
        }
      });

    } catch (error) {
      res.status(500).json({
        success: false,
        message: 'Failed to get payment statistics',
        error: error.message
      });
    }
  }
);
router.post('/chapa/webhook',
  (req, res) => paymentWorkflowController.handleChapaWebhook(req, res)
);
router.get('/chapa/callback',
  async (req, res) => {
    try {
      const { tx_ref, status } = req.query;
      
      if (status === 'success' && tx_ref) {

        res.redirect(`${process.env.FRONTEND_URL}/customer/payments/success?ref=${tx_ref}&status=${status}`);
      } else {

        res.redirect(`${process.env.FRONTEND_URL}/customer/payments/failed?ref=${tx_ref}&status=${status}`);
      }

    } catch (error) {
      console.error('Payment callback error:', error);
      res.redirect(`${process.env.FRONTEND_URL}/customer/payments/failed?error=callback_error`);
    }
  }
);
router.post('/transactions/:paymentTransactionId/cancel',
  authMiddleware,
  [
    param('paymentTransactionId').isMongoId().withMessage('Invalid payment transaction ID'),
    body('reason').optional().isString().trim()
  ],
  handleValidationErrors,
  async (req, res) => {
    try {
      const { paymentTransactionId } = req.params;
      const { reason } = req.body;
      const userId = req.user.id;
      const userRole = req.user.role;

      const paymentTransaction = await PaymentTransaction.findById(paymentTransactionId);

      if (!paymentTransaction) {
        return res.status(404).json({
          success: false,
          message: 'Payment transaction not found'
        });
      }
      if (userRole === 'customer' && paymentTransaction.customerId.toString() !== userId) {
        return res.status(403).json({
          success: false,
          message: 'Unauthorized access'
        });
      }
      if (!['pending', 'processing'].includes(paymentTransaction.status)) {
        return res.status(400).json({
          success: false,
          message: 'Cannot cancel payment in current status'
        });
      }
      paymentTransaction.status = 'cancelled';
      paymentTransaction.errorMessage = reason || 'Payment cancelled by user';
      await paymentTransaction.save();

      res.json({
        success: true,
        message: 'Payment cancelled successfully'
      });

    } catch (error) {
      res.status(500).json({
        success: false,
        message: 'Failed to cancel payment',
        error: error.message
      });
    }
  }
);

export default router;