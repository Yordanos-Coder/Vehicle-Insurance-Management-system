import express from 'express';
import { protect, authorize } from '../middleware/authMiddleware.js';
import {
  registerVehicle,
  getVehicles,
  getVehicle,
  updateVehicle,
  deleteVehicle,
  getMyVehicles,
  getVehicleInsuranceHistory
} from '../controllers/vehicleController.js';

const router = express.Router();

router.use(protect);

router.post('/', registerVehicle);
router.get('/my-vehicles', getMyVehicles);
router.get('/:id', getVehicle);
router.get('/:id/insurance-history', getVehicleInsuranceHistory);
router.put('/:id', updateVehicle);
router.delete('/:id', deleteVehicle);
router.get('/', authorize('admin', 'agent'), getVehicles);

export default router;