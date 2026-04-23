import express from 'express';
import {
  generateReceipt,
  getReceipt,
  getUserReceipts,
  downloadReceiptPDF,
  getPrintableReceipt,
  emailReceipt,
  verifyReceipt
} from '../controllers/receiptController.js';
import { protect, authorize } from '../middleware/authMiddleware.js';

const router = express.Router();

// Public route for receipt verification
router.get('/verify/:receiptNumber', verifyReceipt);

// Protected routes (require authentication)
router.use(protect);

// Generate receipt after payment (typically called by payment webhook)
router.post('/generate/:paymentId', generateReceipt);

// Get user's receipts
router.get('/user', getUserReceipts);
router.get('/user/:userId', authorize('admin', 'staff'), getUserReceipts);

// Get specific receipt
router.get('/:receiptId', getReceipt);

// Download receipt as PDF
router.get('/:receiptId/download', downloadReceiptPDF);

// Get printable receipt (HTML)
router.get('/:receiptId/print', getPrintableReceipt);

// Send receipt via email
router.post('/:receiptId/email', emailReceipt);

export default router;