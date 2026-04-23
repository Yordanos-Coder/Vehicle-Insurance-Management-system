import express from 'express';
import { protect, authorize } from '../middleware/authMiddleware.js';
import {
  createPaymentReminder,
  getStaffPaymentReminders,
  getCustomerPaymentReminders,
  getPaymentReminderDetails,
  processPayment,
  resendPaymentReminder,
  getPaymentStatistics,
  sendOverdueReminders,
  checkContractReminderStatus,
  initializeChapaPayment,
  verifyChapaPayment,
  chapaWebhookCallback
} from '../controllers/paymentReminderController.js';

const router = express.Router();
router.post('/create', 
  protect, 
  authorize('staff', 'admin'), 
  createPaymentReminder
);

router.get('/staff', 
  protect, 
  authorize('staff', 'admin'), 
  getStaffPaymentReminders
);

router.post('/:id/resend', 
  protect, 
  authorize('staff', 'admin'), 
  resendPaymentReminder
);
router.get('/customer', 
  protect, 
  authorize('customer'), 
  getCustomerPaymentReminders
);

router.post('/:reminderId/pay', 
  protect, 
  authorize('customer'), 
  processPayment
);
router.post('/:reminderId/chapa/initialize', 
  protect, 
  authorize('customer'), 
  initializeChapaPayment
);

router.get('/chapa/verify/:txRef', 
  protect, 
  verifyChapaPayment
);
router.post('/chapa/callback', 
  chapaWebhookCallback
);
router.get('/contract/:contractId/status', 
  protect, 
  checkContractReminderStatus
);
router.get('/:id', 
  protect, 
  getPaymentReminderDetails
);
router.get('/admin/statistics', 
  protect, 
  authorize('admin'), 
  getPaymentStatistics
);

router.post('/admin/send-overdue', 
  protect, 
  authorize('admin'), 
  sendOverdueReminders
);

export default router;