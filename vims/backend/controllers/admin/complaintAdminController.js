import Complaint from "../../models/Complaint.js";
import asyncHandler from "../../utils/asyncHandler.js";

export const getComplaints = asyncHandler(async (req, res) => {
  const complaints = await Complaint.find()
    .populate("user", "fullName email phone")
    .populate("assignedTo", "fullName email")
    .sort({ createdAt: -1 });

  res.json({ success: true, data: { complaints } });
});

export const resolveComplaint = asyncHandler(async (req, res) => {
  const complaint = await Complaint.findById(req.params.id);
  if (!complaint) return res.status(404).json({ success: false, message: "Not found" });
  complaint.status = "resolved";
  await complaint.save();
  res.json({ success: true, message: "Resolved", complaint });
});

export const assignComplaintToStaff = asyncHandler(async (req, res) => {
  const { staffId } = req.body;
  const complaint = await Complaint.findById(req.params.id);
  if (!complaint) return res.status(404).json({ success: false, message: "Not found" });
  complaint.assignedTo = staffId;
  complaint.status = "in-progress";
  await complaint.save();
  res.json({ success: true, message: "Assigned", complaint });
});

export const getComplaintStatistics = asyncHandler(async (req, res) => {
  const stats = await Complaint.aggregate([
    { $group: { _id: "$status", count: { $sum: 1 } } }
  ]);
  const map = stats.reduce((acc, s) => { acc[s._id] = s.count; return acc; }, {});
  res.json({
    success: true,
    data: {
      pending: map["pending"] || 0,
      inProgress: map["in-progress"] || 0,
      resolved: map["resolved"] || 0
    }
  });
});