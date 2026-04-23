import express from 'express';
import {
  initiateRenewalReminder,
  getRenewalStatus,
  processRenewalPayment,
  getRenewalStatistics,
  getContractAuditLogs,
  stopAutomaticReminders,
  getContractsApproachingExpiry
} from '../controllers/contractRenewalController.js';
import { authenticateToken } from '../middleware/authMiddleware.js';
import { validateContractAccess } from '../middleware/contractMiddleware.js';

const router = express.Router();

// Apply authentication to all routes
router.use(authenticateToken);

/**
 * Contract Renewal Management Routes
 */

// Staff manually initiates renewal reminder (ONE TIME ONLY)
router.post(
  '/:contractId/renewal/initiate-reminder',
  validateContractAccess(['staff', 'admin']),
  initiateRenewalReminder
);

// Get contract renewal status and reminder history
router.get(
  '/:contractId/renewal/status',
  validateContractAccess(['customer', 'staff', 'admin']),
  getRenewalStatus
);

// Process renewal payment and stop automatic reminders
router.post(
  '/:contractId/renewal/payment',
  validateContractAccess(['customer', 'staff', 'admin']),
  processRenewalPayment
);

// Get audit logs for a contract
router.get(
  '/:contractId/renewal/audit-logs',
  validateContractAccess(['customer', 'staff', 'admin']),
  getContractAuditLogs
);

// Stop automatic reminders manually (emergency stop)
router.post(
  '/:contractId/renewal/stop-reminders',
  validateContractAccess(['staff', 'admin']),
  stopAutomaticReminders
);

/**
 * System-wide Renewal Management Routes
 */

// Get renewal statistics for dashboard (staff/admin only)
router.get('/renewal/statistics', getRenewalStatistics);

// Get contracts approaching expiry (staff/admin only)
router.get('/renewal/approaching-expiry', getContractsApproachingExpiry);

export default router;