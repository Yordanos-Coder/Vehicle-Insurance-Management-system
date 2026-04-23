import express from 'express';
import {
  createPayment,
  processPayment,
  getPayments,
  getPaymentById,
  getCustomerPayments,
  getPolicyPayments,
  getPaymentStats,
  addPaymentNote,
  cancelPayment
} from '../controllers/paymentController.js';

import { initializePayment } from '../controllers/customer/PaymentController.js';
import { protect, authorize } from '../middleware/authMiddleware.js';
import { validatePayment, validatePaymentProcess } from '../middleware/validationMiddleware.js';

const router = express.Router();
router.use(protect);
router.post('/', validatePayment, createPayment);
router.post('/initialize', initializePayment);
router.get('/', getPayments);
router.get('/stats', authorize('admin', 'staff'), getPaymentStats);
router.get('/customer/:customerId', getCustomerPayments);
router.get('/policy/:policyId', getPolicyPayments);
router.get('/:id', getPaymentById);
router.put('/:id/process', authorize('admin', 'staff'), validatePaymentProcess, processPayment);
router.put('/:id/cancel', cancelPayment);
router.post('/:id/notes', authorize('admin', 'staff'), addPaymentNote);

export default router;