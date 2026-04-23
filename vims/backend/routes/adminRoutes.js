import express from "express";
import { protect, authorize } from "../middleware/authMiddleware.js";
import {
    getAllUsers,
    bulkApproveUsers,
    approveUser,
    suspendUser,
    reactivateUser,
    deleteUser,
    updateUserRole,
    getUserDetails,
    getContracts,
    approveContract,
    getAccidentReports,
    updateAccidentStatus,
    getAccidentDetail,
    getClaims,
    getPayments,
    getPolicies,
    createNotice,
    getNotices,
    getSystemAnalytics,
    getDashboardStats,
    getRecentActivities
} from "../controllers/admin/adminController.js";

// Import new accident management routes
import accidentManagementRoutes from "./admin/accidentManagementRoutes.js";

import {
    getComplaints,
    replyToComplaint,
    updateComplaintStatus,
    assignComplaintToStaff,
    getComplaintStatistics,
    getComplaintAnalytics,
    exportComplaintReport
} from "../controllers/customer/complaintController.js";
import { getUserStatistics } from "../controllers/userController.js";

const router = express.Router();
router.use(protect);
router.use(authorize("admin"));
router.get("/users", getAllUsers);
router.get("/users-summary", getUserStatistics);
router.get("/users/:id", getUserDetails);
router.post("/users/bulk-approve", bulkApproveUsers);
router.put("/users/:id/approve", approveUser);
router.put("/users/:id/suspend", suspendUser);
router.put("/users/:id/reactivate", reactivateUser);
router.put("/users/:id/role", updateUserRole);
router.delete("/users/:id", deleteUser);
router.get("/contracts", getContracts);
router.get("/contracts/pending-approval", async (req, res) => {
    try {
        const { getContractsPendingApproval } = await import("../controllers/staffController.js");
        await getContractsPendingApproval(req, res);
    } catch (error) {
        res.status(500).json({ success: false, error_msg: "Failed to get pending contracts" });
    }
});
router.put("/contracts/:id/approve", async (req, res) => {
    try {
        const { approveContract } = await import("../controllers/staffController.js");
        await approveContract(req, res);
    } catch (error) {
        res.status(500).json({ success: false, error_msg: "Failed to process contract approval" });
    }
});
router.put("/contracts/:policyNumber/approve", approveContract);
router.get("/accidents", getAccidentReports);
router.put("/accidents/:id/status", updateAccidentStatus);
router.get("/accidents/:id", getAccidentDetail);

// Use new accident management routes with enhanced functionality
router.use("/accidents", accidentManagementRoutes);
router.get("/claims", getClaims);
router.get("/payments", getPayments);
router.get("/policies", getPolicies);
router.post("/policies", async (req, res) => {

    try {
        const { createPolicy } = await import("../controllers/policyController.js");
        await createPolicy(req, res);
    } catch (error) {
        res.status(500).json({ success: false, error_msg: "Failed to create policy" });
    }
});
router.put("/policies/:id", async (req, res) => {
    try {
        const { updatePolicy } = await import("../controllers/policyController.js");
        await updatePolicy(req, res);
    } catch (error) {
        res.status(500).json({ success: false, error_msg: "Failed to update policy" });
    }
});
router.delete("/policies/:id", async (req, res) => {
    try {
        const { deletePolicy } = await import("../controllers/policyController.js");
        await deletePolicy(req, res);
    } catch (error) {
        res.status(500).json({ success: false, error_msg: "Failed to delete policy" });
    }
});
router.post("/policies/seed", async (req, res) => {
    try {
        const { seedPolicies } = await import("../controllers/policyController.js");
        await seedPolicies(req, res);
    } catch (error) {
        res.status(500).json({ success: false, error_msg: "Failed to seed policies" });
    }
});
router.post("/notices", createNotice);
router.get("/notices", getNotices);

// Complaint management routes
router.get("/complaints", getComplaints);
router.post("/complaints/:id/reply", replyToComplaint);
router.patch("/complaints/:id/status", updateComplaintStatus);
router.put("/complaints/:id/assign", assignComplaintToStaff);
router.get("/complaints/statistics", getComplaintStatistics);
router.get("/complaints/analytics", getComplaintAnalytics);
router.get("/complaints/export", exportComplaintReport);

router.get("/analytics", getSystemAnalytics);
router.get("/dashboard-stats", getDashboardStats);
router.get("/recent-activities", getRecentActivities);

export default router;
