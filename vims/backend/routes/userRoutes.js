import express from "express";
import {
  getAllUsers,
  getUserById,
  approveUser,
  bulkApproveUsers,
  suspendUser,
  reactivateUser,
  updateUserRole,
  deleteUser,
  bulkDeleteUsers,
  getUserStatistics,
  exportUsers,
  getCurrentUser,
  getCurrentUserNotifications,
  markNotificationsRead,
} from "../controllers/userController.js";
import { updateUserProfile } from "../controllers/authController.js";
import { changePassword } from "../controllers/authController.js";
import upload, { getFileUrl } from "../middleware/uploadMiddleware.js";
import User from "../models/user.js";
import { protect, admin } from "../middleware/authMiddleware.js";

const router = express.Router();
router.get("/", protect, admin, getAllUsers);
router.get("/stats", protect, admin, getUserStatistics);
router.get("/me", protect, getCurrentUser);

router.get("/me/notifications", protect, getCurrentUserNotifications);

router.post("/me/notifications/mark-read", protect, markNotificationsRead);
router.put("/me", protect, updateUserProfile);
router.post("/change-password", protect, changePassword);
router.put("/me/avatar", protect, upload.single("avatar"), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ 
        success: false, 
        message: "No file uploaded" 
      });
    }

    console.log('🔄 Avatar upload - File received:', {
      filename: req.file.filename,
      originalname: req.file.originalname,
      size: req.file.size,
      path: req.file.path,
      url: req.file.url
    });
    let avatarUrl = req.file.url || req.file.path;
    if (!avatarUrl) {
      avatarUrl = `${req.protocol}://${req.get("host")}/uploads/avatars/${req.file.filename}`;
    }
    if (avatarUrl && !avatarUrl.startsWith('http')) {
      if (avatarUrl.startsWith('/')) {
        avatarUrl = `${req.protocol}://${req.get("host")}${avatarUrl}`;
      } else {
        avatarUrl = `${req.protocol}://${req.get("host")}/uploads/avatars/${avatarUrl}`;
      }
    }

    console.log('🖼️ Final avatar URL:', avatarUrl);
    const user = await User.findByIdAndUpdate(
      req.user._id,
      { 
        profileImage: avatarUrl, 
        updatedAt: new Date() 
      },
      { new: true }
    ).select("-password");

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found"
      });
    }

    console.log('💾 User updated with avatar:', user.profileImage);
    const userObj = user.toObject ? user.toObject() : { ...user };
    userObj.avatar = avatarUrl;
    userObj.avatarUrl = avatarUrl;
    userObj.profileImage = avatarUrl;

    return res.status(200).json({ 
      success: true, 
      data: { 
        avatarUrl: avatarUrl,
        user: userObj 
      },
      message: "Avatar uploaded successfully"
    });

  } catch (err) {
    console.error("❌ Avatar upload error:", err);
    return res.status(500).json({ 
      success: false, 
      message: "Failed to upload avatar",
      error: process.env.NODE_ENV === 'development' ? err.message : undefined
    });
  }
});
router.put("/preferences", protect, async (req, res) => {
  try {
    const prefs = req.body || {};
    const updated = await User.findByIdAndUpdate(
      req.user._id,
      { preferences: prefs, updatedAt: new Date() },
      { new: true }
    ).select("-password");
    return res
      .status(200)
      .json({ success: true, data: { preferences: updated.preferences } });
  } catch (err) {
    console.error("Save preferences error:", err.message || err);
    return res
      .status(500)
      .json({ success: false, message: "Failed to save preferences" });
  }
});
router.get("/export", protect, admin, exportUsers);
router.get("/:id", protect, admin, getUserById);
router.put("/:id/approve", protect, admin, approveUser);
router.put("/:id/suspend", protect, admin, suspendUser);
router.put("/:id/reactivate", protect, admin, reactivateUser);
router.put("/:id/role", protect, admin, updateUserRole);
router.delete("/:id", protect, admin, deleteUser);
router.post("/bulk/approve", protect, admin, bulkApproveUsers);
router.post("/bulk/delete", protect, admin, bulkDeleteUsers);

export default router;