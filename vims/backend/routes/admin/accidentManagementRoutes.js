import express from 'express';
import {
  getAccidents,
  getAccidentDetail,
  updateAccidentStatus,
  bulkUpdateStatus,
  bulkAssignToStaff,
  exportAccidents,
  getAccidentStatistics,
  autoLinkContracts,
  linkContractToAccident,
  getContractSuggestions
} from '../../controllers/admin/accidentController.js';

const router = express.Router();

// Routes - middleware is inherited from parent router
router.get('/', getAccidents);
router.get('/statistics', getAccidentStatistics);
router.get('/export/:format', exportAccidents);
router.post('/auto-link-contracts', autoLinkContracts); // Auto-link all accidents
router.get('/:id', getAccidentDetail);
router.get('/:id/contract-suggestions', getContractSuggestions); // Get contract suggestions
router.put('/:id/status', updateAccidentStatus);
router.put('/:id/link-contract', linkContractToAccident); // Link specific contract
router.put('/bulk-status', bulkUpdateStatus);
router.put('/bulk-assign', bulkAssignToStaff);

export default router;