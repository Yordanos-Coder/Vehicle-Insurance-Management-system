import Payout from '../models/Payout.js';
import Claim from '../models/claim.js';
import Policy from '../models/policy.js';
import User from '../models/user.js';
import mongoose from 'mongoose';
export const createPayout = async (req, res) => {
  try {
    const {
      claimId,
      amount,
      currency = 'USD',
      payoutType = 'claim_settlement',
      paymentMethod,
      bankDetails,
      description,
      taxDeductions
    } = req.body;
    if (!claimId || !amount || !paymentMethod) {
      return res.status(400).json({
        success: false,
        message: 'Claim ID, amount, and payment method are required'
      });
    }
    const claim = await Claim.findById(claimId)
      .populate('customerId', 'name email phone')
      .populate('policyId', 'policyNumber title');

    if (!claim) {
      return res.status(404).json({
        success: false,
        message: 'Claim not found'
      });
    }

    if (claim.status !== 'approved') {
      return res.status(400).json({
        success: false,
        message: 'Only approved claims can have payouts created'
      });
    }
    const existingPayout = await Payout.findOne({ claimId, status: { $nin: ['rejected', 'cancelled'] } });
    if (existingPayout) {
      return res.status(400).json({
        success: false,
        message: 'A payout already exists for this claim'
      });
    }
    if (amount > claim.approvedAmount) {
      return res.status(400).json({
        success: false,
        message: 'Payout amount cannot exceed approved claim amount'
      });
    }
    const payout = new Payout({
      claimId,
      customerId: claim.customerId._id,
      policyId: claim.policyId._id,
      vehicleId: claim.vehicleId,
      amount,
      currency,
      payoutType,
      paymentMethod,
      bankDetails,
      description,
      taxDeductions,
      processedBy: req.user._id
    });
    payout.workflow.push({
      action: 'created',
      performedBy: req.user._id,
      comments: 'Payout created for approved claim'
    });

    await payout.save();
    await payout.populate([
      { path: 'customerId', select: 'name email phone' },
      { path: 'claimId', select: 'claimNumber type estimatedAmount approvedAmount' },
      { path: 'policyId', select: 'policyNumber title category' },
      { path: 'processedBy', select: 'name email' }
    ]);

    res.status(201).json({
      success: true,
      message: 'Payout created successfully',
      data: payout
    });
  } catch (error) {
    console.error('Create payout error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to create payout',
      error: error.message
    });
  }
};
export const approvePayout = async (req, res) => {
  try {
    const { id } = req.params;
    const { comments } = req.body;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid payout ID'
      });
    }

    const payout = await Payout.findById(id)
      .populate('claimId', 'claimNumber type')
      .populate('customerId', 'name email phone');

    if (!payout) {
      return res.status(404).json({
        success: false,
        message: 'Payout not found'
      });
    }

    if (payout.status !== 'pending') {
      return res.status(400).json({
        success: false,
        message: `Cannot approve payout with status: ${payout.status}`
      });
    }
    await payout.approve(req.user._id, comments);
    await payout.populate([
      { path: 'approvedBy', select: 'name email' },
      { path: 'processedBy', select: 'name email' }
    ]);

    res.json({
      success: true,
      message: 'Payout approved successfully',
      data: payout
    });
  } catch (error) {
    console.error('Approve payout error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to approve payout',
      error: error.message
    });
  }
};
export const rejectPayout = async (req, res) => {
  try {
    const { id } = req.params;
    const { reason } = req.body;

    if (!reason) {
      return res.status(400).json({
        success: false,
        message: 'Rejection reason is required'
      });
    }

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid payout ID'
      });
    }

    const payout = await Payout.findById(id);
    if (!payout) {
      return res.status(404).json({
        success: false,
        message: 'Payout not found'
      });
    }

    if (!['pending', 'approved'].includes(payout.status)) {
      return res.status(400).json({
        success: false,
        message: `Cannot reject payout with status: ${payout.status}`
      });
    }
    await payout.reject(req.user._id, reason);

    res.json({
      success: true,
      message: 'Payout rejected successfully',
      data: payout
    });
  } catch (error) {
    console.error('Reject payout error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to reject payout',
      error: error.message
    });
  }
};
export const processPayout = async (req, res) => {
  try {
    const { id } = req.params;
    const { gatewayTransactionId, gatewayResponse } = req.body;

    const payout = await Payout.findById(id);
    if (!payout) {
      return res.status(404).json({
        success: false,
        message: 'Payout not found'
      });
    }

    if (payout.status !== 'approved') {
      return res.status(400).json({
        success: false,
        message: 'Only approved payouts can be processed'
      });
    }
    await payout.markAsProcessing(req.user._id);
    if (gatewayTransactionId) {
      payout.gatewayTransactionId = gatewayTransactionId;
    }
    if (gatewayResponse) {
      payout.gatewayResponse = gatewayResponse;
    }

    await payout.save();

    res.json({
      success: true,
      message: 'Payout marked as processing',
      data: payout
    });
  } catch (error) {
    console.error('Process payout error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to process payout',
      error: error.message
    });
  }
};
export const completePayout = async (req, res) => {
  try {
    const { id } = req.params;
    const { gatewayResponse } = req.body;

    const payout = await Payout.findById(id)
      .populate('claimId');

    if (!payout) {
      return res.status(404).json({
        success: false,
        message: 'Payout not found'
      });
    }

    if (payout.status !== 'processing') {
      return res.status(400).json({
        success: false,
        message: 'Only processing payouts can be completed'
      });
    }
    await payout.markAsCompleted(gatewayResponse);
    if (payout.claimId) {
      await payout.claimId.settle(payout.amount);
    }

    res.json({
      success: true,
      message: 'Payout completed successfully',
      data: payout
    });
  } catch (error) {
    console.error('Complete payout error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to complete payout',
      error: error.message
    });
  }
};
export const getPayouts = async (req, res) => {
  try {
    const {
      page = 1,
      limit = 20,
      status,
      payoutType,
      customerId,
      claimId,
      startDate,
      endDate,
      sortBy = 'createdAt',
      sortOrder = 'desc'
    } = req.query;

    const query = {};
    if (req.user.role === 'customer') {
      query.customerId = req.user._id;
    } else if (customerId) {
      query.customerId = customerId;
    }
    if (status) query.status = status;
    if (payoutType) query.payoutType = payoutType;
    if (claimId) query.claimId = claimId;
    if (startDate || endDate) {
      query.createdAt = {};
      if (startDate) query.createdAt.$gte = new Date(startDate);
      if (endDate) query.createdAt.$lte = new Date(endDate);
    }

    const sort = {};
    sort[sortBy] = sortOrder === 'desc' ? -1 : 1;

    const pageNum = parseInt(page, 10);
    const limitNum = parseInt(limit, 10);

    const totalDocs = await Payout.countDocuments(query);
    const totalPages = Math.ceil(totalDocs / limitNum);

    const payouts = await Payout.find(query)
      .populate('customerId', 'name email phone')
      .populate('claimId', 'claimNumber type status')
      .populate('policyId', 'policyNumber title')
      .populate('approvedBy', 'name email')
      .populate('processedBy', 'name email')
      .sort(sort)
      .skip((pageNum - 1) * limitNum)
      .limit(limitNum);

    res.json({
      success: true,
      data: {
        payouts,
        pagination: {
          totalDocs,
          totalPages,
          page: pageNum,
          limit: limitNum,
          hasNextPage: pageNum < totalPages,
          hasPrevPage: pageNum > 1
        }
      }
    });
  } catch (error) {
    console.error('Get payouts error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch payouts',
      error: error.message
    });
  }
};
export const getPayoutById = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid payout ID'
      });
    }

    const payout = await Payout.findById(id)
      .populate('customerId', 'name email phone address')
      .populate('claimId', 'claimNumber type status estimatedAmount approvedAmount')
      .populate('policyId', 'policyNumber title category')
      .populate('approvedBy', 'name email')
      .populate('processedBy', 'name email')
      .populate('workflow.performedBy', 'name email');

    if (!payout) {
      return res.status(404).json({
        success: false,
        message: 'Payout not found'
      });
    }
    if (req.user.role === 'customer' && payout.customerId._id.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Access denied'
      });
    }

    res.json({
      success: true,
      data: payout
    });
  } catch (error) {
    console.error('Get payout error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch payout',
      error: error.message
    });
  }
};
export const getPendingPayouts = async (req, res) => {
  try {
    const payouts = await Payout.getPendingPayouts();

    res.json({
      success: true,
      data: payouts
    });
  } catch (error) {
    console.error('Get pending payouts error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch pending payouts',
      error: error.message
    });
  }
};
export const getCustomerPayouts = async (req, res) => {
  try {
    const { customerId } = req.params;
    const { limit = 10, status } = req.query;
    if (req.user.role === 'customer' && customerId !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Access denied'
      });
    }

    const payouts = await Payout.findByCustomer(customerId, { limit: parseInt(limit), status });

    res.json({
      success: true,
      data: payouts
    });
  } catch (error) {
    console.error('Get customer payouts error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch customer payouts',
      error: error.message
    });
  }
};
export const getClaimPayouts = async (req, res) => {
  try {
    const { claimId } = req.params;

    const payouts = await Payout.findByClaim(claimId);
    if (req.user.role === 'customer' && payouts.length > 0) {
      const firstPayout = payouts[0];
      if (firstPayout.customerId._id.toString() !== req.user._id.toString()) {
        return res.status(403).json({
          success: false,
          message: 'Access denied'
        });
      }
    }

    res.json({
      success: true,
      data: payouts
    });
  } catch (error) {
    console.error('Get claim payouts error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch claim payouts',
      error: error.message
    });
  }
};
export const getPayoutStats = async (req, res) => {
  try {
    const { startDate, endDate } = req.query;
    
    const dateRange = {};
    if (startDate) dateRange.start = startDate;
    if (endDate) dateRange.end = endDate;

    const stats = await Payout.getPayoutStats(dateRange);
    const recentPayouts = await Payout.find()
      .populate('customerId', 'name email')
      .populate('claimId', 'claimNumber type')
      .sort({ createdAt: -1 })
      .limit(10);

    res.json({
      success: true,
      data: {
        statistics: stats[0] || {
          totalPayouts: 0,
          totalPaid: 0,
          totalNet: 0,
          byStatus: []
        },
        recentPayouts
      }
    });
  } catch (error) {
    console.error('Get payout stats error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch payout statistics',
      error: error.message
    });
  }
};
export const addWorkflowEntry = async (req, res) => {
  try {
    const { id } = req.params;
    const { action, comments, metadata } = req.body;

    if (!action) {
      return res.status(400).json({
        success: false,
        message: 'Action is required'
      });
    }

    const payout = await Payout.findById(id);
    if (!payout) {
      return res.status(404).json({
        success: false,
        message: 'Payout not found'
      });
    }

    await payout.addWorkflowEntry(action, req.user._id, comments, metadata);

    res.json({
      success: true,
      message: 'Workflow entry added successfully',
      data: payout
    });
  } catch (error) {
    console.error('Add workflow entry error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to add workflow entry',
      error: error.message
    });
  }
};