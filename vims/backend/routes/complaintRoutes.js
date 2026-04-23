import express from "express";
import upload from "../middleware/uploadMiddleware.js";
import { protect } from "../middleware/authMiddleware.js";
import { createComplaint, getMyComplaints, addCustomerReply } from "../controllers/customer/complaintController.js";

const router = express.Router();

router.post("/", protect, upload.array('attachments', 10), createComplaint);
router.get("/", protect, getMyComplaints);
router.post("/:id/reply", protect, addCustomerReply);

export default router;

