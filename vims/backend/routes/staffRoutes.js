import express from 'express';
import * as staffController from '../controllers/staffController.js';
import upload from '../middleware/uploadMiddleware.js';

const router = express.Router();
import { protect, authorize } from '../middleware/authMiddleware.js';
const staffOnly = authorize('staff', 'admin');
router.get('/test', protect, staffOnly, (req, res) => {
  res.json({ 
    success: true, 
    message: 'Staff API is working!', 
    user: {
      id: req.user._id,
      email: req.user.email,
      role: req.user.role
    }
  });
});
router.get('/customers', protect, staffOnly, staffController.getAllCustomers);
router.get('/contracts', protect, staffOnly, staffController.viewAllContracts);
router.post('/contracts', protect, staffOnly, upload.single('vehiclePhoto'), staffController.createContract);
router.put('/contracts/:id/calculate-premium', protect, staffOnly, staffController.calculatePremium);

router.put('/contracts/:id/confirm-vehicle-value', protect, staffOnly, staffController.confirmVehicleValue);
router.put('/contracts/:id/adjust-vehicle-value', protect, staffOnly, staffController.adjustVehicleValue);
router.put('/contracts/:id/approve', protect, staffOnly, staffController.approveContract);
router.put('/contracts/:id/reject', protect, staffOnly, staffController.approveContract);

router.post('/contracts/:id/notify-customer', protect, staffOnly, staffController.notifyCustomer);
router.post('/premium/calculate', protect, staffOnly, staffController.calculatePremiumAdvanced);
router.post('/premium/save', protect, staffOnly, staffController.savePremiumCalculation);
router.get('/premium/history', protect, staffOnly, staffController.getPremiumHistory);
router.get('/complaints', protect, staffOnly, staffController.getComplaints);
router.put('/complaints/:id/status', protect, staffOnly, staffController.updateComplaintStatus);
router.get('/accidents', protect, staffOnly, staffController.getAccidentReports);
router.put('/accidents/:id/status', protect, staffOnly, staffController.updateReportStatus);
export default router;
