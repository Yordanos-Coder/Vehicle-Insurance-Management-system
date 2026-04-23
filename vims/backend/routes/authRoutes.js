import express from "express";
const router = express.Router();
import User from "../models/user.js";
import {
  registerUser,
  loginUser,
  googleLogin,
  verifyEmail,
  resendVerificationEmail,
  sendPasswordResetToken,
  passwordReset,
  getCurrentUser,
  updateUserProfile,
  changePassword,
  logoutUser,
  healthCheck,
  devSetPassword,
  getAllUsers,
  updateUserRole,
  adminResetUserPassword,
  debugGetVerification
} from "../controllers/authController.js";
import { protect, authorize } from "../middleware/authMiddleware.js";
router.post("/register", registerUser);
router.post("/login", loginUser);
router.post("/google", googleLogin);
router.get("/health", healthCheck);
router.get("/verify-email", verifyEmail);
router.post("/verify-email", verifyEmail);
router.post("/resend-verification", resendVerificationEmail);
router.post("/forgot-password", sendPasswordResetToken);
router.post("/reset-password", passwordReset);
router.get("/me", protect, getCurrentUser);
router.put("/profile", protect, updateUserProfile);
router.post("/change-password", protect, changePassword);
router.post("/logout", protect, logoutUser);
router.get("/admin/users", protect, authorize(["admin"]), getAllUsers);
router.put("/admin/users/:userId/role", protect, authorize(["admin"]), updateUserRole);
router.post("/admin/reset-password", protect, authorize(["admin"]), adminResetUserPassword);
if (process.env.NODE_ENV !== "production") {
  router.post("/dev/set-password", devSetPassword);
  router.get("/dev/debug-user/:email", protect, authorize(["admin"]), async (req, res) => {
    try {
      const { email } = req.params;
      const user = await User.findOne({ email }).select("+password +loginAttempts");

      if (!user) {
        return res.status(404).json({ error: "User not found" });
      }

      res.json({
        success: true,
        data: {
          email: user.email,
          role: user.role,
          status: user.status,
          isEmailVerified: user.isEmailVerified,
          hasPassword: !!user.password,
          isBcrypt: user.password?.startsWith("$2"),
          createdAt: user.createdAt,
          lastLogin: user.lastLogin
        }
      });
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  });
  router.post("/dev/debug-get-verification", debugGetVerification);
  router.get("/dev/email-config", async (req, res) => {
    try {
      const EmailService = (await import("../services/email.service.js")).default;
      const info = EmailService.isTransporterReady ? EmailService.isTransporterReady() : { ready: false };
      return res.status(200).json({ success: true, data: info });
    } catch (err) {
      return res.status(500).json({ success: false, error_msg: err.message || String(err) });
    }
  });
}

export default router;
