import express from 'express';
import {
  initiateCompensationPayment,
  approveCompensationPayment,
  rejectCompensationPayment,
  processPaymentThroughChapa,
  handleChapaCallback,
  verifyPayment,
  getPaymentDetails,
  getAllCompensationPayments,
  getPendingApprovals,
  getPaymentStatistics,
  getCustomerPayments,
  cancelCompensationPayment,
  addPaymentNote
} from '../controllers/compensationPaymentController.js';
import { protect, adminOnly } from '../middleware/authMiddleware.js';

const router = express.Router();

// Public route for Chapa callback (no authentication required)
router.post('/chapa/callback', handleChapaCallback);

// Protected routes - require authentication
router.use(protect);

// Customer routes
router.get('/my-payments', getCustomerPayments);
router.get('/:paymentId/details', getPaymentDetails);

// Admin-only routes
router.post('/initiate', adminOnly, initiateCompensationPayment);
router.post('/:paymentId/approve', adminOnly, approveCompensationPayment);
router.post('/:paymentId/reject', adminOnly, rejectCompensationPayment);
router.post('/:paymentId/process-chapa', adminOnly, processPaymentThroughChapa);
router.post('/:paymentId/cancel', adminOnly, cancelCompensationPayment);
router.post('/:paymentId/notes', adminOnly, addPaymentNote);
router.get('/:paymentId/verify', adminOnly, verifyPayment);
router.get('/pending-approvals', adminOnly, getPendingApprovals);
router.get('/statistics', adminOnly, getPaymentStatistics);
router.get('/', adminOnly, getAllCompensationPayments);

export default router;
