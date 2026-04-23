import Complaint from "../../models/Complaint.js";
import { getFileUrl } from "../../middleware/uploadMiddleware.js";
import asyncHandler from "../../utils/asyncHandler.js";

export const createComplaint = asyncHandler(async (req, res) => {
  console.log('➡️ [createComplaint] incoming request from:', req.user?._id || 'anonymous');
  console.log('➡️ [createComplaint] files present:', !!req.files, Object.keys(req.files || {}).length ? Object.keys(req.files) : 'none');

  const { 
    title, 
    description, 
    complaintType,
    contactMethod = 'email'
  } = req.body;

  // Validation
  if (!description || !complaintType) {
    return res.status(400).json({ 
      success: false,
      error_msg: "Description and complaint category are required" 
    });
  }

  if (description.trim().length < 10) {
    return res.status(400).json({ 
      success: false,
      error_msg: "Description must be at least 10 characters long" 
    });
  }

  // Auto-generate title from category if not provided
  const categoryNames = {
    claim_processing: "Claim Processing Issue",
    policy_management: "Policy Management Issue",
    payment_billing: "Payment & Billing Issue",
    customer_service: "Customer Service Issue",
    technical_issues: "Technical Issue",
    documentation: "Documentation Issue",
    other: "General Complaint"
  };

  const complaintTitle = title && title.trim().length >= 10 
    ? title.trim() 
    : categoryNames[complaintType] || "Customer Complaint";

  // Handle file attachments
  const attachments = [];
  if (req.files?.attachments) {
    const files = Array.isArray(req.files.attachments) ? req.files.attachments : [req.files.attachments];
    files.forEach((file) => {
      attachments.push({
        url: getFileUrl(file.filename, "complaints"),
        filename: file.filename,
        originalName: file.originalname,
        size: file.size,
        mimeType: file.mimetype
      });
    });
  }

  // Create complaint with professional structure
  const complaint = await Complaint.create({
    user: req.user._id,
    title: complaintTitle,
    description: description.trim(),
    complaintType,
    contactMethod,
    attachments,
    status: 'pending',
    submittedAt: new Date(),
    responses: []
  });

  // Populate user information for response
  await complaint.populate('user', 'fullName email phone');

  res.status(201).json({
    success: true,
    message: "Complaint submitted successfully. We will respond within 24-48 hours.",
    data: { complaint }
  });
});

export const getMyComplaints = asyncHandler(async (req, res) => {
  const complaints = await Complaint.find({ user: req.user._id })
    .populate('responses.user', 'fullName email role')
    .sort({ createdAt: -1 });
  
  res.json({
    success: true,
    data: { complaints }
  });
});

export const getComplaints = asyncHandler(async (req, res) => {
  const { status, category, search, page = 1, limit = 20 } = req.query;
  
  // Build filter query
  const filter = {};
  
  if (status && status !== 'all') {
    filter.status = status;
  }
  
  if (category && category !== 'all') {
    filter.complaintType = category;
  }
  
  if (search) {
    filter.$or = [
      { title: { $regex: search, $options: 'i' } },
      { description: { $regex: search, $options: 'i' } }
    ];
  }

  // Execute query with pagination
  const complaints = await Complaint.find(filter)
    .populate("user", "fullName email phone")
    .populate("assignedTo", "fullName email")
    .sort({ createdAt: -1 })
    .limit(limit * 1)
    .skip((page - 1) * limit);

  const total = await Complaint.countDocuments(filter);

  res.json({
    success: true,
    data: {
      complaints,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / limit)
      }
    }
  });
});

export const replyToComplaint = asyncHandler(async (req, res) => {
  const { message } = req.body;
  const complaintId = req.params.id;

  if (!message || !message.trim()) {
    return res.status(400).json({
      success: false,
      error_msg: "Reply message is required"
    });
  }

  const complaint = await Complaint.findById(complaintId);
  
  if (!complaint) {
    return res.status(404).json({
      success: false,
      error_msg: "Complaint not found"
    });
  }

  // Add response
  complaint.responses.push({
    message: message.trim(),
    timestamp: new Date(),
    user: req.user._id,
    internalNote: false
  });

  // Update status if it's still pending
  if (complaint.status === 'pending') {
    complaint.status = 'in-progress';
  }

  complaint.lastResponseAt = new Date();
  await complaint.save();

  // Populate for response
  await complaint.populate([
    { path: 'user', select: 'fullName email phone' },
    { path: 'responses.user', select: 'fullName email role' }
  ]);

  res.json({
    success: true,
    message: "Reply sent successfully",
    data: { complaint }
  });
});

export const updateComplaintStatus = asyncHandler(async (req, res) => {
  const { status } = req.body;
  const complaintId = req.params.id;

  const validStatuses = ['pending', 'in-progress', 'resolved', 'closed'];
  
  if (!validStatuses.includes(status)) {
    return res.status(400).json({
      success: false,
      error_msg: "Invalid status. Must be one of: " + validStatuses.join(', ')
    });
  }

  const complaint = await Complaint.findById(complaintId);
  
  if (!complaint) {
    return res.status(404).json({
      success: false,
      error_msg: "Complaint not found"
    });
  }

  complaint.status = status;
  complaint.lastUpdatedAt = new Date();
  
  if (status === 'resolved') {
    complaint.resolvedAt = new Date();
  }

  await complaint.save();

  res.json({
    success: true,
    message: `Complaint status updated to ${status}`,
    data: { complaint }
  });
});

export const assignComplaintToStaff = asyncHandler(async (req, res) => {
  const { staffId } = req.body;
  const complaintId = req.params.id;

  const complaint = await Complaint.findById(complaintId);
  
  if (!complaint) {
    return res.status(404).json({
      success: false,
      error_msg: "Complaint not found"
    });
  }

  complaint.assignedTo = staffId;
  complaint.status = "in-progress";
  complaint.assignedAt = new Date();
  
  await complaint.save();

  await complaint.populate([
    { path: 'user', select: 'fullName email phone' },
    { path: 'assignedTo', select: 'fullName email' }
  ]);

  res.json({
    success: true,
    message: "Complaint assigned to staff member",
    data: { complaint }
  });
});

export const addCustomerReply = asyncHandler(async (req, res) => {
  const { message } = req.body;
  const complaintId = req.params.id;

  if (!message || !message.trim()) {
    return res.status(400).json({
      success: false,
      error_msg: "Reply message is required"
    });
  }

  const complaint = await Complaint.findById(complaintId);
  
  if (!complaint) {
    return res.status(404).json({
      success: false,
      error_msg: "Complaint not found"
    });
  }

  // Verify the complaint belongs to the current user
  if (complaint.user.toString() !== req.user._id.toString()) {
    return res.status(403).json({
      success: false,
      error_msg: "Access denied"
    });
  }

  // Add customer response
  complaint.responses.push({
    message: message.trim(),
    timestamp: new Date(),
    user: req.user._id,
    internalNote: false
  });

  // Update status if it was resolved/closed back to in-progress
  if (complaint.status === 'resolved' || complaint.status === 'closed') {
    complaint.status = 'in-progress';
  }

  complaint.lastResponseAt = new Date();
  await complaint.save();

  // Populate for response
  await complaint.populate([
    { path: 'user', select: 'fullName email phone' },
    { path: 'responses.user', select: 'fullName email role' }
  ]);

  res.json({
    success: true,
    message: "Reply sent successfully",
    data: { complaint }
  });
});
export const getComplaintStatistics = asyncHandler(async (req, res) => {
  const stats = await Complaint.aggregate([
    {
      $group: {
        _id: "$status",
        count: { $sum: 1 },
      },
    },
  ]);

  // Get category statistics
  const categoryStats = await Complaint.aggregate([
    {
      $group: {
        _id: "$complaintType",
        count: { $sum: 1 },
      },
    },
  ]);

  // Calculate response time statistics
  const responseTimeStats = await Complaint.aggregate([
    {
      $match: {
        status: { $in: ['resolved', 'closed'] },
        resolvedAt: { $exists: true }
      }
    },
    {
      $project: {
        responseTime: {
          $divide: [
            { $subtract: ["$resolvedAt", "$createdAt"] },
            1000 * 60 * 60 * 24 // Convert to days
          ]
        }
      }
    },
    {
      $group: {
        _id: null,
        avgResponseTime: { $avg: "$responseTime" },
        minResponseTime: { $min: "$responseTime" },
        maxResponseTime: { $max: "$responseTime" }
      }
    }
  ]);

  const result = {
    statusStats: {
      pending: stats.find((s) => s._id === "pending")?.count || 0,
      inProgress: stats.find((s) => s._id === "in-progress")?.count || 0,
      resolved: stats.find((s) => s._id === "resolved")?.count || 0,
      closed: stats.find((s) => s._id === "closed")?.count || 0,
      total: stats.reduce((sum, s) => sum + s.count, 0)
    },
    categoryStats: categoryStats.reduce((acc, stat) => {
      acc[stat._id] = stat.count;
      return acc;
    }, {}),
    responseTime: responseTimeStats[0] || {
      avgResponseTime: 0,
      minResponseTime: 0,
      maxResponseTime: 0
    }
  };

  res.json({
    success: true,
    data: result
  });
});
export const getComplaintAnalytics = asyncHandler(async (req, res) => {
  const { days = 30, metric = 'all' } = req.query;
  const startDate = new Date();
  startDate.setDate(startDate.getDate() - parseInt(days));

  try {
    // Basic statistics
    const totalComplaints = await Complaint.countDocuments({
      createdAt: { $gte: startDate }
    });

    const statusStats = await Complaint.aggregate([
      { $match: { createdAt: { $gte: startDate } } },
      { $group: { _id: '$status', count: { $sum: 1 } } }
    ]);

    const categoryStats = await Complaint.aggregate([
      { $match: { createdAt: { $gte: startDate } } },
      { $group: { _id: '$complaintType', count: { $sum: 1 } } }
    ]);

    // Trend data (daily complaints)
    const trendData = await Complaint.aggregate([
      { $match: { createdAt: { $gte: startDate } } },
      {
        $group: {
          _id: {
            $dateToString: { format: '%Y-%m-%d', date: '$createdAt' }
          },
          count: { $sum: 1 }
        }
      },
      { $sort: { '_id': 1 } }
    ]);

    // Response time analysis
    const responseTimeStats = await Complaint.aggregate([
      {
        $match: {
          createdAt: { $gte: startDate },
          lastResponseAt: { $exists: true }
        }
      },
      {
        $project: {
          responseTime: {
            $divide: [
              { $subtract: ['$lastResponseAt', '$createdAt'] },
              1000 * 60 * 60 // Convert to hours
            ]
          }
        }
      },
      {
        $bucket: {
          groupBy: '$responseTime',
          boundaries: [0, 1, 4, 24, 72, Infinity],
          default: 'Other',
          output: { count: { $sum: 1 } }
        }
      }
    ]);

    // Calculate average response time
    const avgResponseTime = await Complaint.aggregate([
      {
        $match: {
          createdAt: { $gte: startDate },
          lastResponseAt: { $exists: true }
        }
      },
      {
        $project: {
          responseTime: {
            $divide: [
              { $subtract: ['$lastResponseAt', '$createdAt'] },
              1000 * 60 * 60 // Convert to hours
            ]
          }
        }
      },
      {
        $group: {
          _id: null,
          avgTime: { $avg: '$responseTime' }
        }
      }
    ]);

    // Resolution rate
    const resolvedCount = await Complaint.countDocuments({
      createdAt: { $gte: startDate },
      status: { $in: ['resolved', 'closed'] }
    });

    const resolutionRate = totalComplaints > 0 ? (resolvedCount / totalComplaints * 100).toFixed(1) : 0;

    // Growth rate (compare with previous period)
    const previousPeriodStart = new Date(startDate);
    previousPeriodStart.setDate(previousPeriodStart.getDate() - parseInt(days));
    
    const previousPeriodCount = await Complaint.countDocuments({
      createdAt: { $gte: previousPeriodStart, $lt: startDate }
    });

    const growthRate = previousPeriodCount > 0 
      ? (((totalComplaints - previousPeriodCount) / previousPeriodCount) * 100).toFixed(1)
      : 0;

    // Performance insights
    const insights = {
      fastestCategory: 'claim_processing', // This would be calculated based on actual data
      slowestCategory: 'technical_issues',
      topPerformer: 'Admin Team'
    };

    const analytics = {
      totalComplaints,
      avgResponseTime: avgResponseTime[0]?.avgTime?.toFixed(1) || 0,
      resolutionRate: parseFloat(resolutionRate),
      satisfactionScore: 4.2, // This would come from customer feedback
      growthRate: parseFloat(growthRate),
      statusStats: statusStats.reduce((acc, stat) => {
        acc[stat._id] = stat.count;
        return acc;
      }, {}),
      categoryStats: categoryStats.reduce((acc, stat) => {
        acc[stat._id] = stat.count;
        return acc;
      }, {}),
      trendData: {
        labels: trendData.map(d => d._id),
        data: trendData.map(d => d.count)
      },
      responseTimeDistribution: responseTimeStats.map(r => r.count),
      insights
    };

    res.json({
      success: true,
      data: analytics
    });
  } catch (error) {
    console.error('Analytics error:', error);
    res.status(500).json({
      success: false,
      error_msg: 'Failed to generate analytics'
    });
  }
});

export const exportComplaintReport = asyncHandler(async (req, res) => {
  const { days = 30 } = req.query;
  const startDate = new Date();
  startDate.setDate(startDate.getDate() - parseInt(days));

  try {
    const complaints = await Complaint.find({
      createdAt: { $gte: startDate }
    })
    .populate('user', 'fullName email')
    .populate('responses.user', 'fullName role')
    .sort({ createdAt: -1 });

    // Generate CSV content
    const csvHeader = 'ID,Title,Category,Status,Customer,Email,Created,Resolved,Response Count\n';
    const csvRows = complaints.map(complaint => {
      return [
        complaint._id,
        `"${complaint.title.replace(/"/g, '""')}"`,
        complaint.complaintType,
        complaint.status,
        complaint.user?.fullName || 'Unknown',
        complaint.user?.email || 'Unknown',
        complaint.createdAt.toISOString().split('T')[0],
        complaint.resolvedAt ? complaint.resolvedAt.toISOString().split('T')[0] : '',
        complaint.responses?.length || 0
      ].join(',');
    }).join('\n');

    const csvContent = csvHeader + csvRows;

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename=complaint-report-${days}days.csv`);
    res.send(csvContent);
  } catch (error) {
    console.error('Export error:', error);
    res.status(500).json({
      success: false,
      error_msg: 'Failed to export report'
    });
  }
});