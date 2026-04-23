import express from 'express';
import {
  submitClaimReport,
  getUserClaims,
  getClaimById,
  updateClaimStatus,
  addClaimDocuments,
  getClaimStatistics,
  deleteClaim
} from '../controllers/claimController.js';
import { protect, authorize } from '../middleware/authMiddleware.js';
import upload from '../middleware/uploadMiddleware.js';

const router = express.Router();
const claimUpload = upload.fields([
  { name: 'photos', maxCount: 5 },
  { name: 'documents', maxCount: 10 }
]);
router.post('/report', protect, claimUpload, submitClaimReport);
router.get('/my-claims', protect, getUserClaims);
router.get('/statistics', protect, getClaimStatistics);
router.get('/:id', protect, getClaimById);
router.post('/:id/documents', protect, claimUpload, addClaimDocuments);
router.delete('/:id', protect, deleteClaim);
router.put('/:id/status', protect, authorize(['admin', 'staff']), updateClaimStatus);

export default router;