import express from 'express';
import GeneratedPolicy from '../models/GeneratedPolicy.js';
import Contract from '../models/Contract.js';
import PolicyGenerationService from '../services/PolicyGenerationService.js';
import { protect as authMiddleware } from '../middleware/authMiddleware.js';
import fs from 'fs';
import path from 'path';

const router = express.Router();
/**
 * Get all generated policies for the authenticated customer
 */
router.get('/customers/policies/generated', authMiddleware, async (req, res) => {
  try {
    const { status, sortBy = 'newest', limit = 50 } = req.query;
    let query = { customerId: req.user._id };
    if (status && status !== 'all') {
      query.status = status;
    }
    let sortCriteria = {};
    switch (sortBy) {
      case 'newest':
        sortCriteria = { 'validityPeriod.issuedDate': -1 };
        break;
      case 'oldest':
        sortCriteria = { 'validityPeriod.issuedDate': 1 };
        break;
      case 'expiry':
        sortCriteria = { 'validityPeriod.endDate': 1 };
        break;
      case 'premium':
        sortCriteria = { 'premiumDetails.totalPremium': -1 };
        break;
      default:
        sortCriteria = { 'validityPeriod.issuedDate': -1 };
    }
    
    const policies = await GeneratedPolicy.find(query)
      .sort(sortCriteria)
      .limit(parseInt(limit))
      .populate('contractId', 'contractNumber status')
      .select('-auditTrail -metadata');
    const enhancedPolicies = policies.map(policy => {
      const policyObj = policy.toObject();
      return {
        ...policyObj,
        daysUntilExpiry: policy.daysUntilExpiry,
        isActive: policy.isActive(),
        isExpiringSoon: policy.isExpiringSoon(30)
      };
    });
    
    res.json({
      success: true,
      data: enhancedPolicies,
      meta: {
        total: enhancedPolicies.length,
        hasMore: enhancedPolicies.length === parseInt(limit)
      }
    });
    
  } catch (error) {
    console.error('Error fetching customer policies:', error);
    res.status(500).json({
      success: false,
      error_msg: 'Failed to fetch policies'
    });
  }
});

/**
 * Get specific policy details for customer
 */
router.get('/customers/policies/:policyId', authMiddleware, async (req, res) => {
  try {
    const policy = await GeneratedPolicy.findOne({
      _id: req.params.policyId,
      customerId: req.user._id
    })
      .populate('contractId', 'contractNumber status createdAt')
      .populate('approvalDetails.approvedBy', 'fullName email')
      .select('-auditTrail -metadata');
    
    if (!policy) {
      return res.status(404).json({
        success: false,
        error_msg: 'Policy not found'
      });
    }
    const enhancedPolicy = {
      ...policy.toObject(),
      daysUntilExpiry: policy.daysUntilExpiry,
      isActive: policy.isActive(),
      isExpiringSoon: policy.isExpiringSoon(30),
      statusDescription: policy.statusDescription
    };
    
    res.json({
      success: true,
      data: enhancedPolicy
    });
    
  } catch (error) {
    console.error('Error fetching policy details:', error);
    res.status(500).json({
      success: false,
      error_msg: 'Failed to fetch policy details'
    });
  }
});

/**
 * Download policy document
 */
router.get('/customers/policies/:policyId/download/:documentType', authMiddleware, async (req, res) => {
  try {
    const { policyId, documentType } = req.params;
    const validTypes = ['policyDocument', 'certificate', 'schedule'];
    if (!validTypes.includes(documentType)) {
      return res.status(400).json({
        success: false,
        error_msg: 'Invalid document type'
      });
    }
    
    const policy = await GeneratedPolicy.findOne({
      _id: policyId,
      customerId: req.user._id
    });
    
    if (!policy) {
      return res.status(404).json({
        success: false,
        error_msg: 'Policy not found'
      });
    }
    
    const document = policy.documents[documentType];
    if (!document || !document.path) {
      return res.status(404).json({
        success: false,
        error_msg: 'Document not found'
      });
    }
    if (!fs.existsSync(document.path)) {
      return res.status(404).json({
        success: false,
        error_msg: 'Document file not found on server'
      });
    }
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${document.filename}"`);
    const fileStream = fs.createReadStream(document.path);
    fileStream.pipe(res);
    
  } catch (error) {
    console.error('Error downloading policy document:', error);
    res.status(500).json({
      success: false,
      error_msg: 'Failed to download document'
    });
  }
});

/**
 * Get policy summary for customer dashboard
 */
router.get('/customers/policies/summary', authMiddleware, async (req, res) => {
  try {
    const policies = await GeneratedPolicy.find({ customerId: req.user._id });
    
    const summary = {
      totalPolicies: policies.length,
      activePolicies: policies.filter(p => p.status === 'active').length,
      expiredPolicies: policies.filter(p => p.status === 'expired').length,
      expiringSoon: policies.filter(p => p.isExpiringSoon(30) && p.status === 'active').length,
      totalPremium: policies.reduce((sum, p) => sum + (p.premiumDetails?.totalPremium || 0), 0),
      nextRenewal: policies
        .filter(p => p.status === 'active')
        .sort((a, b) => new Date(a.validityPeriod.endDate) - new Date(b.validityPeriod.endDate))[0]?.validityPeriod.endDate
    };
    
    res.json({
      success: true,
      data: summary
    });
    
  } catch (error) {
    console.error('Error fetching policy summary:', error);
    res.status(500).json({
      success: false,
      error_msg: 'Failed to fetch policy summary'
    });
  }
});
/**
 * Generate policy from approved contract (Staff only)
 */
router.post('/staff/policies/generate/:contractId', authMiddleware, async (req, res) => {
  try {

    if (!['staff', 'admin'].includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        error_msg: 'Access denied. Staff or admin role required.'
      });
    }
    
    const { contractId } = req.params;
    const policy = await PolicyGenerationService.generatePolicyFromContract(contractId, req.user._id);
    
    res.status(201).json({
      success: true,
      data: policy,
      message: 'Policy generated successfully'
    });
    
  } catch (error) {
    console.error('Error generating policy:', error);
    res.status(500).json({
      success: false,
      error_msg: error.message || 'Failed to generate policy'
    });
  }
});

/**
 * Get all policies for staff management
 */
router.get('/staff/policies', authMiddleware, async (req, res) => {
  try {

    if (!['staff', 'admin'].includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        error_msg: 'Access denied. Staff or admin role required.'
      });
    }
    
    const { status, search, sortBy = 'newest', limit = 50, page = 1 } = req.query;
    let query = {};
    if (status && status !== 'all') {
      query.status = status;
    }
    
    if (search) {
      query.$or = [
        { policyNumber: { $regex: search, $options: 'i' } },
        { 'vehicleDetails.plateNumber': { $regex: search, $options: 'i' } },
        { 'vehicleDetails.make': { $regex: search, $options: 'i' } },
        { 'vehicleDetails.model': { $regex: search, $options: 'i' } }
      ];
    }
    let sortCriteria = {};
    switch (sortBy) {
      case 'newest':
        sortCriteria = { 'validityPeriod.issuedDate': -1 };
        break;
      case 'oldest':
        sortCriteria = { 'validityPeriod.issuedDate': 1 };
        break;
      case 'expiry':
        sortCriteria = { 'validityPeriod.endDate': 1 };
        break;
      case 'premium':
        sortCriteria = { 'premiumDetails.totalPremium': -1 };
        break;
      default:
        sortCriteria = { 'validityPeriod.issuedDate': -1 };
    }
    
    const skip = (parseInt(page) - 1) * parseInt(limit);
    
    const [policies, total] = await Promise.all([
      GeneratedPolicy.find(query)
        .sort(sortCriteria)
        .skip(skip)
        .limit(parseInt(limit))
        .populate('customerId', 'fullName email phone')
        .populate('contractId', 'contractNumber status')
        .populate('approvalDetails.approvedBy', 'fullName'),
      GeneratedPolicy.countDocuments(query)
    ]);
    
    res.json({
      success: true,
      data: policies,
      meta: {
        total,
        page: parseInt(page),
        limit: parseInt(limit),
        totalPages: Math.ceil(total / parseInt(limit))
      }
    });
    
  } catch (error) {
    console.error('Error fetching policies for staff:', error);
    res.status(500).json({
      success: false,
      error_msg: 'Failed to fetch policies'
    });
  }
});

/**
 * Update policy status (Staff/Admin only)
 */
router.put('/staff/policies/:policyId/status', authMiddleware, async (req, res) => {
  try {

    if (!['staff', 'admin'].includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        error_msg: 'Access denied. Staff or admin role required.'
      });
    }
    
    const { policyId } = req.params;
    const { status, reason } = req.body;
    const validStatuses = ['active', 'expired', 'cancelled', 'suspended', 'pending_renewal'];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        error_msg: 'Invalid status'
      });
    }
    
    const policy = await GeneratedPolicy.findById(policyId);
    if (!policy) {
      return res.status(404).json({
        success: false,
        error_msg: 'Policy not found'
      });
    }
    const previousStatus = policy.status;
    policy.status = status;
    policy.addAuditEntry(
      'updated',
      req.user._id,
      `Status changed from ${previousStatus} to ${status}. Reason: ${reason || 'No reason provided'}`,
      { status: previousStatus }
    );
    
    await policy.save();
    
    res.json({
      success: true,
      data: policy,
      message: 'Policy status updated successfully'
    });
    
  } catch (error) {
    console.error('Error updating policy status:', error);
    res.status(500).json({
      success: false,
      error_msg: 'Failed to update policy status'
    });
  }
});
/**
 * Get policy analytics (Admin only)
 */
router.get('/admin/policies/analytics', authMiddleware, async (req, res) => {
  try {

    if (req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        error_msg: 'Access denied. Admin role required.'
      });
    }
    
    const { period = '30d' } = req.query;
    const endDate = new Date();
    const startDate = new Date();
    
    switch (period) {
      case '7d':
        startDate.setDate(startDate.getDate() - 7);
        break;
      case '30d':
        startDate.setDate(startDate.getDate() - 30);
        break;
      case '90d':
        startDate.setDate(startDate.getDate() - 90);
        break;
      case '1y':
        startDate.setFullYear(startDate.getFullYear() - 1);
        break;
      default:
        startDate.setDate(startDate.getDate() - 30);
    }
    const [
      totalPolicies,
      activePolicies,
      expiredPolicies,
      cancelledPolicies,
      recentPolicies,
      totalPremium,
      averagePremium,
      expiringSoon
    ] = await Promise.all([
      GeneratedPolicy.countDocuments(),
      GeneratedPolicy.countDocuments({ status: 'active' }),
      GeneratedPolicy.countDocuments({ status: 'expired' }),
      GeneratedPolicy.countDocuments({ status: 'cancelled' }),
      GeneratedPolicy.countDocuments({
        'validityPeriod.issuedDate': { $gte: startDate, $lte: endDate }
      }),
      GeneratedPolicy.aggregate([
        { $group: { _id: null, total: { $sum: '$premiumDetails.totalPremium' } } }
      ]),
      GeneratedPolicy.aggregate([
        { $group: { _id: null, average: { $avg: '$premiumDetails.totalPremium' } } }
      ]),
      GeneratedPolicy.countDocuments({
        status: 'active',
        'validityPeriod.endDate': { $lte: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000) }
      })
    ]);
    const coverageDistribution = await GeneratedPolicy.aggregate([
      { $group: { _id: '$coverageDetails.type', count: { $sum: 1 } } }
    ]);
    const monthlyTrend = await GeneratedPolicy.aggregate([
      {
        $match: {
          'validityPeriod.issuedDate': { $gte: startDate, $lte: endDate }
        }
      },
      {
        $group: {
          _id: {
            year: { $year: '$validityPeriod.issuedDate' },
            month: { $month: '$validityPeriod.issuedDate' }
          },
          count: { $sum: 1 },
          totalPremium: { $sum: '$premiumDetails.totalPremium' }
        }
      },
      { $sort: { '_id.year': 1, '_id.month': 1 } }
    ]);
    
    const analytics = {
      overview: {
        totalPolicies,
        activePolicies,
        expiredPolicies,
        cancelledPolicies,
        recentPolicies,
        expiringSoon
      },
      financial: {
        totalPremium: totalPremium[0]?.total || 0,
        averagePremium: averagePremium[0]?.average || 0
      },
      distribution: {
        coverageTypes: coverageDistribution
      },
      trends: {
        monthly: monthlyTrend
      }
    };
    
    res.json({
      success: true,
      data: analytics
    });
    
  } catch (error) {
    console.error('Error fetching policy analytics:', error);
    res.status(500).json({
      success: false,
      error_msg: 'Failed to fetch policy analytics'
    });
  }
});

/**
 * Bulk policy operations (Admin only)
 */
router.post('/admin/policies/bulk-action', authMiddleware, async (req, res) => {
  try {

    if (req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        error_msg: 'Access denied. Admin role required.'
      });
    }
    
    const { action, policyIds, reason } = req.body;
    const validActions = ['cancel', 'suspend', 'activate'];
    if (!validActions.includes(action)) {
      return res.status(400).json({
        success: false,
        error_msg: 'Invalid action'
      });
    }
    
    if (!Array.isArray(policyIds) || policyIds.length === 0) {
      return res.status(400).json({
        success: false,
        error_msg: 'Policy IDs array is required'
      });
    }
    const statusMap = {
      cancel: 'cancelled',
      suspend: 'suspended',
      activate: 'active'
    };
    const newStatus = statusMap[action];
    const updateResult = await GeneratedPolicy.updateMany(
      { _id: { $in: policyIds } },
      {
        $set: { status: newStatus },
        $push: {
          auditTrail: {
            action: 'updated',
            performedBy: req.user._id,
            performedAt: new Date(),
            details: `Bulk ${action} operation. Reason: ${reason || 'No reason provided'}`
          }
        }
      }
    );
    
    res.json({
      success: true,
      data: {
        modifiedCount: updateResult.modifiedCount,
        action,
        newStatus
      },
      message: `Successfully ${action}ed ${updateResult.modifiedCount} policies`
    });
    
  } catch (error) {
    console.error('Error performing bulk policy action:', error);
    res.status(500).json({
      success: false,
      error_msg: 'Failed to perform bulk action'
    });
  }
});

export default router;