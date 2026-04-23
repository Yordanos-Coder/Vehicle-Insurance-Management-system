import express from 'express';
import {
  initializePayment,
  verifyPayment,
  getPaymentStatus,
  handleCallback,
  getCustomerPayments,
  sendPaymentReminder,
  getPaymentReminders,
  getAllPayments,
  getCustomerPaymentReminders,
  markReminderViewed
} from '../controllers/chapaPaymentController.js';
import { protect, authorize } from '../middleware/authMiddleware.js';
import { validatePaymentInitialization, validatePaymentReminder } from '../middleware/validationMiddleware.js';

const router = express.Router();
router.post('/callback', handleCallback);
router.use(protect);
router.post('/initialize', validatePaymentInitialization, initializePayment);
router.get('/verify/:txRef', verifyPayment);
router.get('/status/:txRef', getPaymentStatus);
router.get('/my-payments', getCustomerPayments);
router.get('/my-reminders', getCustomerPaymentReminders);
router.patch('/reminders/:reminderId/viewed', markReminderViewed);
router.post('/reminders', authorize('staff', 'admin'), validatePaymentReminder, sendPaymentReminder);
router.get('/reminders', authorize('staff', 'admin'), getPaymentReminders);
router.get('/all', authorize('admin'), getAllPayments);

export default router;