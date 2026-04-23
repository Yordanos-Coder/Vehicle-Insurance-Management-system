import express from 'express';
import {
  createPayout,
  approvePayout,
  rejectPayout,
  processPayout,
  completePayout,
  getPayouts,
  getPayoutById,
  getPendingPayouts,
  getCustomerPayouts,
  getClaimPayouts,
  getPayoutStats,
  addWorkflowEntry
} from '../controllers/payoutController.js';
import { protect, authorize } from '../middleware/authMiddleware.js';
import { validatePayout, validatePayoutApproval } from '../middleware/validationMiddleware.js';

const router = express.Router();
router.use(protect);
router.post('/', authorize('admin', 'staff'), validatePayout, createPayout);
router.get('/', getPayouts);
router.get('/pending', authorize('admin', 'staff'), getPendingPayouts);
router.get('/stats', authorize('admin', 'staff'), getPayoutStats);
router.get('/customer/:customerId', getCustomerPayouts);
router.get('/claim/:claimId', getClaimPayouts);
router.get('/:id', getPayoutById);
router.put('/:id/approve', authorize('admin'), validatePayoutApproval, approvePayout);
router.put('/:id/reject', authorize('admin'), rejectPayout);
router.put('/:id/process', authorize('admin', 'staff'), processPayout);
router.put('/:id/complete', authorize('admin', 'staff'), completePayout);
router.post('/:id/workflow', authorize('admin', 'staff'), addWorkflowEntry);

export default router;