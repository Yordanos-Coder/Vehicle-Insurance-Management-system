import Claim from '../models/claim.js';
import User from '../models/user.js';
import Policy from '../models/policy.js';
import Notification from '../models/Notification.js';
import AuditLog from '../models/AuditLog.js';
import { uploadToCloudinary, deleteFromCloudinary } from '../utils/cloudinary.js';
const createAuditLog = async (action, targetClaim, performedBy, details = {}) => {
  try {
    await AuditLog.create({
      action,
      targetModel: 'Claim',
      targetId: targetClaim._id || targetClaim,
      performedBy: performedBy._id || performedBy,
      details,
      ipAddress: details.ipAddress,
      userAgent: details.userAgent
    });
  } catch (error) {
    console.error('Audit log creation failed:', error.message);
  }
};

const sendClaimNotification = async (userId, type, title, message, metadata = {}) => {
  try {
    await Notification.create({
      userId,
      type,
      title,
      message,
      metadata,
      status: 'unread'
    });
  } catch (error) {
    console.error('Notification creation failed:', error.message);
  }
};
export const submitClaimReport = async (req, res) => {
  try {
    const {
      accidentDate,
      accidentTime,
      location,
      description,
      vehicleDamage,
      thirdPartyInvolved,
      thirdPartyDetails,
      policeReport,
      policeReportNumber,
      injuries,
      injuryDetails
    } = req.body;
    if (!accidentDate || !location || !description || !vehicleDamage) {
      return res.status(400).json({
        success: false,
        error_msg: 'Missing required fields: accidentDate, location, description, vehicleDamage'
      });
    }
    const activePolicy = await Policy.findOne({
      userId: req.user._id,
      status: 'active',
      endDate: { $gte: new Date() }
    });

    if (!activePolicy) {
      return res.status(400).json({
        success: false,
        error_msg: 'No active insurance policy found. Please ensure you have an active policy to submit a claim.'
      });
    }
    let parsedThirdPartyDetails = null;
    if (thirdPartyInvolved && thirdPartyDetails) {
      try {
        parsedThirdPartyDetails = typeof thirdPartyDetails === 'string' 
          ? JSON.parse(thirdPartyDetails) 
          : thirdPartyDetails;
      } catch (error) {
        parsedThirdPartyDetails = { details: thirdPartyDetails };
      }
    }
    const uploadedPhotos = [];
    if (req.files && req.files.photos) {
      const photos = Array.isArray(req.files.photos) ? req.files.photos : [req.files.photos];
      
      for (const photo of photos) {
        try {
          const uploadResult = await uploadToCloudinary(photo, 'claims/photos');
          uploadedPhotos.push({
            filename: uploadResult.public_id,
            originalName: photo.name,
            path: uploadResult.secure_url,
            size: photo.size
          });
        } catch (uploadError) {
          console.error('Photo upload failed:', uploadError);

        }
      }
    }
    const claim = new Claim({
      userId: req.user._id,
      policyId: activePolicy._id,
      accidentDate: new Date(accidentDate),
      accidentTime,
      location,
      description,
      vehicleDamage,
      thirdPartyInvolved: thirdPartyInvolved === 'true' || thirdPartyInvolved === true,
      thirdPartyDetails: parsedThirdPartyDetails,
      policeReport: policeReport === 'true' || policeReport === true,
      policeReportNumber,
      injuries: injuries === 'true' || injuries === true,
      injuryDetails,
      photos: uploadedPhotos,
      status: 'submitted',
      submittedAt: new Date()
    });

    await claim.save();
    await claim.populate('userId', 'fullName email phone');
    await claim.populate('policyId', 'policyNumber vehicleDetails');
    await createAuditLog(
      'CLAIM_SUBMITTED',
      claim,
      req.user,
      {
        accidentDate,
        location,
        hasPhotos: uploadedPhotos.length > 0,
        thirdPartyInvolved: claim.thirdPartyInvolved,
        ipAddress: req.ip
      }
    );
    await sendClaimNotification(
      req.user._id,
      'claim_submitted',
      'Claim Submitted Successfully',
      `Your claim ${claim.claimNumber} has been submitted and is under review.`,
      {
        claimNumber: claim.claimNumber,
        submittedAt: claim.submittedAt,
        estimatedProcessingTime: '3-5 business days'
      }
    );
    return res.status(201).json({
      success: true,
      data: {
        claim: {
          ...claim.toObject(),
          ageInDays: claim.ageInDays
        }
      },
      message: 'Claim report submitted successfully. Our team will review it shortly.'
    });

  } catch (error) {
    console.error('❌ Submit Claim Report Error:', error.message);
    if (req.files && req.files.photos) {
      const photos = Array.isArray(req.files.photos) ? req.files.photos : [req.files.photos];
      for (const photo of photos) {
        try {
        } catch (cleanupError) {
          console.error('File cleanup failed:', cleanupError);
        }
      }
    }

    return res.status(500).json({
      success: false,
      error_msg: 'Failed to submit claim report',
      details: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
};
export const getUserClaims = async (req, res) => {
  try {
    const { page = 1, limit = 10, status = '' } = req.query;
    
    const filter = { userId: req.user._id };
    if (status) {
      filter.status = status;
    }

    const claims = await Claim.find(filter)
      .populate('policyId', 'policyNumber vehicleDetails')
      .populate('assessedBy', 'fullName')
      .populate('assignedTo', 'fullName')
      .sort({ createdAt: -1 })
      .limit(parseInt(limit))
      .skip((parseInt(page) - 1) * parseInt(limit))
      .lean();

    const total = await Claim.countDocuments(filter);
    const stats = await Claim.aggregate([
      { $match: { userId: req.user._id } },
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 }
        }
      }
    ]);

    const statusCounts = stats.reduce((acc, curr) => {
      acc[curr._id] = curr.count;
      return acc;
    }, {});

    return res.status(200).json({
      success: true,
      data: {
        claims,
        pagination: {
          totalPages: Math.ceil(total / limit),
          currentPage: parseInt(page),
          totalClaims: total,
          hasNext: page < Math.ceil(total / limit),
          hasPrev: page > 1
        },
        statistics: {
          total: total,
          byStatus: statusCounts,
          submitted: statusCounts.submitted || 0,
          underReview: statusCounts.under_review || 0,
          approved: statusCounts.approved || 0,
          paid: statusCounts.paid || 0
        }
      },
      message: 'Claims retrieved successfully'
    });

  } catch (error) {
    console.error('❌ Get User Claims Error:', error.message);
    return res.status(500).json({
      success: false,
      error_msg: 'Failed to retrieve claims',
      details: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
};
export const getClaimById = async (req, res) => {
  try {
    const { id } = req.params;

    const claim = await Claim.findById(id)
      .populate('userId', 'fullName email phone plateNumber vehicleModel')
      .populate('policyId', 'policyNumber startDate endDate coverageAmount vehicleDetails')
      .populate('assessedBy', 'fullName email')
      .populate('assignedTo', 'fullName email')
      .populate('statusHistory.changedBy', 'fullName');

    if (!claim) {
      return res.status(404).json({
        success: false,
        error_msg: 'Claim not found'
      });
    }
    if (claim.userId._id.toString() !== req.user._id.toString() && 
        !['admin', 'staff'].includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        error_msg: 'Access denied. You can only view your own claims.'
      });
    }

    return res.status(200).json({
      success: true,
      data: {
        claim: {
          ...claim.toObject(),
          ageInDays: claim.ageInDays
        }
      },
      message: 'Claim details retrieved successfully'
    });

  } catch (error) {
    console.error('❌ Get Claim By ID Error:', error.message);
    return res.status(500).json({
      success: false,
      error_msg: 'Failed to retrieve claim details',
      details: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
};
export const updateClaimStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status, notes, estimatedAmount, internalNotes } = req.body;

    const claim = await Claim.findById(id);
    if (!claim) {
      return res.status(404).json({
        success: false,
        error_msg: 'Claim not found'
      });
    }
    const validStatuses = ['submitted', 'under_review', 'requires_more_info', 'approved', 'rejected', 'paid', 'closed'];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        error_msg: 'Invalid status',
        details: `Status must be one of: ${validStatuses.join(', ')}`
      });
    }
    if (estimatedAmount !== undefined) {
      claim.estimatedAmount = estimatedAmount;
    }

    await claim.updateStatus(status, req.user._id, notes);
    if (internalNotes) {
      await claim.addInternalNote(internalNotes, req.user._id, true);
    }
    await claim.populate('userId', 'fullName email');
    await createAuditLog(
      'CLAIM_STATUS_UPDATED',
      claim,
      req.user,
      {
        previousStatus: claim.statusHistory[claim.statusHistory.length - 2]?.status || 'submitted',
        newStatus: status,
        notes,
        ipAddress: req.ip
      }
    );
    let notificationTitle = '';
    let notificationMessage = '';

    switch (status) {
      case 'under_review':
        notificationTitle = 'Claim Under Review';
        notificationMessage = `Your claim ${claim.claimNumber} is now being reviewed by our team.`;
        break;
      case 'approved':
        notificationTitle = 'Claim Approved';
        notificationMessage = `Great news! Your claim ${claim.claimNumber} has been approved.`;
        break;
      case 'rejected':
        notificationTitle = 'Claim Decision';
        notificationMessage = `An update is available for your claim ${claim.claimNumber}.`;
        break;
      case 'paid':
        notificationTitle = 'Claim Payment Processed';
        notificationMessage = `Payment for your claim ${claim.claimNumber} has been processed.`;
        break;
    }

    if (notificationTitle) {
      await sendClaimNotification(
        claim.userId._id,
        'claim_status_updated',
        notificationTitle,
        notificationMessage,
        {
          claimNumber: claim.claimNumber,
          newStatus: status,
          updatedAt: new Date(),
          notes: notes || ''
        }
      );
    }

    return res.status(200).json({
      success: true,
      data: {
        claim: {
          ...claim.toObject(),
          ageInDays: claim.ageInDays
        }
      },
      message: `Claim status updated to ${status} successfully`
    });

  } catch (error) {
    console.error('❌ Update Claim Status Error:', error.message);
    return res.status(500).json({
      success: false,
      error_msg: 'Failed to update claim status',
      details: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
};
export const addClaimDocuments = async (req, res) => {
  try {
    const { id } = req.params;
    const { documentType } = req.body;

    const claim = await Claim.findById(id);
    if (!claim) {
      return res.status(404).json({
        success: false,
        error_msg: 'Claim not found'
      });
    }
    if (claim.userId.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        error_msg: 'Access denied. You can only add documents to your own claims.'
      });
    }

    const uploadedDocuments = [];
    if (req.files && req.files.documents) {
      const documents = Array.isArray(req.files.documents) ? req.files.documents : [req.files.documents];
      
      for (const document of documents) {
        try {
          const uploadResult = await uploadToCloudinary(document, 'claims/documents');
          uploadedDocuments.push({
            type: documentType || 'other',
            filename: uploadResult.public_id,
            originalName: document.name,
            path: uploadResult.secure_url
          });
        } catch (uploadError) {
          console.error('Document upload failed:', uploadError);
        }
      }
    }
    claim.supportingDocuments.push(...uploadedDocuments);
    await claim.save();
    await createAuditLog(
      'CLAIM_DOCUMENTS_ADDED',
      claim,
      req.user,
      {
        documentCount: uploadedDocuments.length,
        documentTypes: uploadedDocuments.map(doc => doc.type),
        ipAddress: req.ip
      }
    );

    return res.status(200).json({
      success: true,
      data: {
        claim: {
          ...claim.toObject(),
          ageInDays: claim.ageInDays
        }
      },
      message: `${uploadedDocuments.length} document(s) added to claim successfully`
    });

  } catch (error) {
    console.error('❌ Add Claim Documents Error:', error.message);
    return res.status(500).json({
      success: false,
      error_msg: 'Failed to add documents to claim',
      details: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
};
export const getClaimStatistics = async (req, res) => {
  try {
    let matchCondition = {};
    if (req.user.role === 'customer') {
      matchCondition.userId = req.user._id;
    }

    const [
      totalClaims,
      submittedClaims,
      underReviewClaims,
      approvedClaims,
      paidClaims,
      claimsByMonth,
      averageProcessingTime
    ] = await Promise.all([
      Claim.countDocuments(matchCondition),
      Claim.countDocuments({ ...matchCondition, status: 'submitted' }),
      Claim.countDocuments({ ...matchCondition, status: 'under_review' }),
      Claim.countDocuments({ ...matchCondition, status: 'approved' }),
      Claim.countDocuments({ ...matchCondition, status: 'paid' }),
      Claim.aggregate([
        { $match: matchCondition },
        {
          $group: {
            _id: {
              year: { $year: '$createdAt' },
              month: { $month: '$createdAt' }
            },
            count: { $sum: 1 }
          }
        },
        { $sort: { '_id.year': -1, '_id.month': -1 } },
        { $limit: 12 }
      ]),
      Claim.aggregate([
        { 
          $match: { 
            ...matchCondition,
            closedAt: { $exists: true } 
          } 
        },
        {
          $project: {
            processingTime: {
              $divide: [
                { $subtract: ['$closedAt', '$submittedAt'] },
                1000 * 60 * 60 * 24
              ]
            }
          }
        },
        {
          $group: {
            _id: null,
            avgProcessingTime: { $avg: '$processingTime' }
          }
        }
      ])
    ]);

    const stats = {
      overview: {
        total: totalClaims,
        submitted: submittedClaims,
        underReview: underReviewClaims,
        approved: approvedClaims,
        paid: paidClaims
      },
      monthlyTrend: claimsByMonth.map(item => ({
        period: `${item._id.year}-${String(item._id.month).padStart(2, '0')}`,
        count: item.count
      })),
      performance: {
        averageProcessingTime: averageProcessingTime[0]?.avgProcessingTime || 0,
        approvalRate: totalClaims > 0 ? (approvedClaims / totalClaims) * 100 : 0
      }
    };

    return res.status(200).json({
      success: true,
      data: stats,
      message: 'Claim statistics retrieved successfully'
    });

  } catch (error) {
    console.error('❌ Get Claim Statistics Error:', error.message);
    return res.status(500).json({
      success: false,
      error_msg: 'Failed to retrieve claim statistics',
      details: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
};
export const deleteClaim = async (req, res) => {
  try {
    const { id } = req.params;

    const claim = await Claim.findById(id);
    if (!claim) {
      return res.status(404).json({
        success: false,
        error_msg: 'Claim not found'
      });
    }
    if (claim.userId.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        error_msg: 'Access denied. You can only delete your own claims.'
      });
    }
    if (claim.status !== 'submitted') {
      return res.status(400).json({
        success: false,
        error_msg: 'Cannot delete claim that has already been processed'
      });
    }
    for (const photo of claim.photos) {
      try {
        await deleteFromCloudinary(photo.filename);
      } catch (deleteError) {
        console.error('Photo deletion failed:', deleteError);
      }
    }

    for (const document of claim.supportingDocuments) {
      try {
        await deleteFromCloudinary(document.filename);
      } catch (deleteError) {
        console.error('Document deletion failed:', deleteError);
      }
    }

    await Claim.findByIdAndDelete(id);
    await createAuditLog(
      'CLAIM_DELETED',
      claim,
      req.user,
      {
        claimNumber: claim.claimNumber,
        status: claim.status,
        ipAddress: req.ip
      }
    );

    return res.status(200).json({
      success: true,
      message: 'Claim deleted successfully',
      data: {
        deletedClaimId: id,
        deletedAt: new Date()
      }
    });

  } catch (error) {
    console.error('❌ Delete Claim Error:', error.message);
    return res.status(500).json({
      success: false,
      error_msg: 'Failed to delete claim',
      details: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
};

export default {
  submitClaimReport,
  getUserClaims,
  getClaimById,
  updateClaimStatus,
  addClaimDocuments,
  getClaimStatistics,
  deleteClaim
};