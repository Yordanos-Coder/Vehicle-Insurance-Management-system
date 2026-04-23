import express from "express";
import { protect, admin } from "../../middleware/authMiddleware.js";
import { getComplaints, resolveComplaint, assignComplaintToStaff, getComplaintStatistics } from "../../controllers/admin/complaintAdminController.js";

const router = express.Router();

router.use(protect, admin);
router.get("/", getComplaints);
router.put("/:id/resolve", resolveComplaint);
router.put("/:id/assign", assignComplaintToStaff);
router.get("/stats", getComplaintStatistics);

export default router;