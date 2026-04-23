/*
import Complaint from "../../models/Complaint.js";
import User from "../../models/user.js";
export const getComplaints = async (req, res) => {
  try {
    const { 
      page = 1, 
      limit = 10, 
      status = '',
      search = '',
      sortBy = 'createdAt',
      sortOrder = 'desc'
    } = req.query;
    
    const filter = {};
    if (status) filter.status = status;
    
    if (search) {
      filter.$or = [
        { title: { $regex: search, $options: 'i' } },
        { 'userId.fullName': { $regex: search, $options: 'i' } },
        { 'userId.email': { $regex: search, $options: 'i' } }
      ];
    }

    const sortConfig = {};
    sortConfig[sortBy] = sortOrder === 'desc' ? -1 : 1;

    const complaints = await Complaint.find(filter)
      .populate('userId', 'fullName email phone')
      .populate('assignedTo', 'fullName email')
      .sort(sortConfig)
      .limit(limit * 1)
      .skip((page - 1) * limit)
      .lean();

    const total = await Complaint.countDocuments(filter);

    return res.status(200).json({
      success: true,
      data: {
        complaints,
        pagination: {
          totalPages: Math.ceil(total / limit),
          currentPage: parseInt(page),
          total,
          hasNext: page < Math.ceil(total / limit),
          hasPrev: page > 1
        }
      },
      message: "Complaints retrieved successfully"
    });

  } catch (err) {
    console.error("❌ Get Complaints Error:", err.message);
    return res.status(500).json({ 
      success: false,
      error_msg: "Failed to retrieve complaints"
    });
  }
};
export const resolveComplaint = async (req, res) => {
  try {
    const { id } = req.params;
    const { resolutionNotes } = req.body;

    const complaint = await Complaint.findByIdAndUpdate(
      id,
      { 
        status: 'resolved',
        resolutionNotes,
        resolvedAt: new Date(),
        resolvedBy: req.user._id,
        updatedAt: new Date()
      },
      { new: true }
    ).populate('userId', 'fullName email phone');

    if (!complaint) {
      return res.status(404).json({
        success: false,
        error_msg: "Complaint not found"
      });
    }

    return res.status(200).json({
      success: true,
      data: { complaint },
      message: "Complaint resolved successfully"
    });

  } catch (err) {
    console.error("❌ Resolve Complaint Error:", err.message);
    return res.status(500).json({ 
      success: false,
      error_msg: "Failed to resolve complaint"
    });
  }
};
export const assignComplaintToStaff = async (req, res) => {
  try {
    const { id } = req.params;
    const { staffId } = req.body;

    const staff = await User.findOne({ _id: staffId, role: 'staff' });
    if (!staff) {
      return res.status(404).json({
        success: false,
        error_msg: "Staff member not found"
      });
    }

    const complaint = await Complaint.findByIdAndUpdate(
      id,
      { 
        assignedTo: staffId,
        status: 'assigned',
        updatedAt: new Date()
      },
      { new: true }
    ).populate('userId', 'fullName email phone')
     .populate('assignedTo', 'fullName email');

    if (!complaint) {
      return res.status(404).json({
        success: false,
        error_msg: "Complaint not found"
      });
    }

    return res.status(200).json({
      success: true,
      data: { complaint },
      message: "Complaint assigned to staff successfully"
    });

  } catch (err) {
    console.error("❌ Assign Complaint Error:", err.message);
    return res.status(500).json({ 
      success: false,
      error_msg: "Failed to assign complaint"
    });
  }
};
export const getComplaintStatistics = async (req, res) => {
  try {
    const totalComplaints = await Complaint.countDocuments();
    const pendingComplaints = await Complaint.countDocuments({ status: 'pending' });
    const resolvedComplaints = await Complaint.countDocuments({ status: 'resolved' });
    const assignedComplaints = await Complaint.countDocuments({ status: 'assigned' });

    return res.status(200).json({
      success: true,
      data: {
        totalComplaints,
        pendingComplaints,
        resolvedComplaints,
        assignedComplaints
      },
      message: "Complaint statistics retrieved successfully"
    });

  } catch (err) {
    console.error("❌ Get Complaint Statistics Error:", err.message);
    return res.status(500).json({ 
      success: false,
      error_msg: "Failed to retrieve complaint statistics"
    });
  }
};

export default {
  getComplaints,
  resolveComplaint,
  assignComplaintToStaff,
  getComplaintStatistics
};*/

import Complaint from "../../models/Complaint.js";
import { getFileUrl } from "../../middleware/uploadMiddleware.js";
import asyncHandler from "../../utils/asyncHandler.js";

/**
 * POST /api/customers/complaints
 * multipart/form-data with attachments[]
 */
export const createComplaint = asyncHandler(async (req, res) => {
  const { title, description, policyNumber, complaintType, incidentDetails, priority } = req.body;
  if (!description) {
    return res.status(400).json({ success: false, message: "Description is required" });
  }

  // If no title provided, generate a short title from the description
  const finalTitle = (title && String(title).trim())
    ? String(title).trim()
    : (String(description).trim().slice(0, 60) + (String(description).trim().length > 60 ? '...' : ''));

  const attachments = [];
  if (req.files && req.files.length) {
    for (const f of req.files) {
      attachments.push({ filename: f.filename, url: getFileUrl(f.filename) });
    }
  }

  const complaint = await Complaint.create({
    user: req.user._id,
    title: finalTitle,
    description,
    policyNumber: policyNumber || undefined,
    complaintType: complaintType || "Other",
    incidentDetails: incidentDetails ? JSON.parse(incidentDetails) : undefined,
    attachments,
    priority: priority || "Medium",
    createdByIp: req.ip
  });

  return res.status(201).json({ success: true, message: "Complaint submitted", complaint });
});

export const getMyComplaints = asyncHandler(async (req, res) => {
  const complaints = await Complaint.find({ user: req.user._id }).sort({ createdAt: -1 });
  res.json({ success: true, data: { complaints } });
});
