import express from "express";
import {
  createNotice,
  getNotices,
  deleteNotice,
  updateNotice,
  getNoticeById,
  getNoticesByTarget
} from "../controllers/admin/noticeController.js";
import { protect, admin } from "../middleware/authMiddleware.js";

const router = express.Router();
router.get("/", protect, getNotices);
router.get("/target/:target", protect, getNoticesByTarget);
router.get("/:id", protect, getNoticeById);
router.post("/", protect, admin, createNotice);
router.put("/:id", protect, admin, updateNotice);
router.delete("/:id", protect, admin, deleteNotice);

export default router;