import Payment from '../models/Payment.js';
import Policy from '../models/policy.js';
import User from '../models/user.js';
import mongoose from 'mongoose';
export const createPayment = async (req, res) => {
  try {
    const {
      policyId,
      amount,
      currency = 'USD',
      paymentMethod,
      paymentType = 'premium',
      description,
      dueDate,
      metadata
    } = req.body;
    if (!policyId || !amount || !paymentMethod) {
      return res.status(400).json({
        success: false,
        message: 'Policy ID, amount, and payment method are required'
      });
    }
    const policy = await Policy.findById(policyId);
    if (!policy) {
      return res.status(404).json({
        success: false,
        message: 'Policy not found'
      });
    }
    if (req.user.role === 'customer' && policy.customerId?.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'You can only create payments for your own policies'
      });
    }
    if (amount <= 0) {
      return res.status(400).json({
        success: false,
        message: 'Payment amount must be greater than zero'
      });
    }
    const payment = new Payment({
      customerId: policy.customerId || req.user._id,
      policyId,
      amount,
      currency,
      paymentMethod,
      paymentType,
      description,
      dueDate: dueDate ? new Date(dueDate) : null,
      metadata: {
        ...metadata,
        ipAddress: req.ip,
        userAgent: req.get('User-Agent')
      },
      processedBy: req.user.role !== 'customer' ? req.user._id : null
    });

    await payment.save();
    await payment.populate([
      { path: 'customerId', select: 'name email phone' },
      { path: 'policyId', select: 'policyNumber title category premium' },
      { path: 'processedBy', select: 'name email' }
    ]);

    res.status(201).json({
      success: true,
      message: 'Payment created successfully',
      data: payment
    });
  } catch (error) {
    console.error('Create payment error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to create payment',
      error: error.message
    });
  }
};
export const processPayment = async (req, res) => {
  try {
    const { id } = req.params;
    const { status, gatewayTransactionId, gatewayResponse, failureReason } = req.body;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid payment ID'
      });
    }

    const payment = await Payment.findById(id);
    if (!payment) {
      return res.status(404).json({
        success: false,
        message: 'Payment not found'
      });
    }
    if (!['pending', 'processing'].includes(payment.status)) {
      return res.status(400).json({
        success: false,
        message: `Cannot process payment with status: ${payment.status}`
      });
    }
    payment.status = status;
    payment.processedBy = req.user._id;
    
    if (gatewayTransactionId) {
      payment.gatewayTransactionId = gatewayTransactionId;
    }
    
    if (gatewayResponse) {
      payment.gatewayResponse = gatewayResponse;
    }

    if (status === 'completed') {
      payment.paidAt = new Date();
      if (payment.paymentType === 'premium' || payment.paymentType === 'renewal') {
        const policy = await Policy.findById(payment.policyId);
        if (policy) {
          policy.status = 'active';
          policy.lastPaymentDate = new Date();
          await policy.save();
        }
      }
    } else if (status === 'failed') {
      payment.failureReason = failureReason || 'Payment processing failed';
    }

    await payment.save();
    await payment.populate([
      { path: 'customerId', select: 'name email phone' },
      { path: 'policyId', select: 'policyNumber title category' },
      { path: 'processedBy', select: 'name email' }
    ]);

    res.json({
      success: true,
      message: `Payment ${status} successfully`,
      data: payment
    });
  } catch (error) {
    console.error('Process payment error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to process payment',
      error: error.message
    });
  }
};
export const getPayments = async (req, res) => {
  try {
    const {
      page = 1,
      limit = 20,
      status,
      paymentType,
      customerId,
      policyId,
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
    if (paymentType) query.paymentType = paymentType;
    if (policyId) query.policyId = policyId;
    if (startDate || endDate) {
      query.createdAt = {};
      if (startDate) query.createdAt.$gte = new Date(startDate);
      if (endDate) query.createdAt.$lte = new Date(endDate);
    }

    const sort = {};
    sort[sortBy] = sortOrder === 'desc' ? -1 : 1;

    const pageNum = parseInt(page, 10);
    const limitNum = parseInt(limit, 10);

    const totalDocs = await Payment.countDocuments(query);
    const totalPages = Math.ceil(totalDocs / limitNum);

    const payments = await Payment.find(query)
      .populate('customerId', 'name email phone')
      .populate('policyId', 'policyNumber title category')
      .populate('processedBy', 'name email')
      .sort(sort)
      .skip((pageNum - 1) * limitNum)
      .limit(limitNum);

    res.json({
      success: true,
      data: {
        payments,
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
    console.error('Get payments error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch payments',
      error: error.message
    });
  }
};
export const getPaymentById = async (req, res) => {
  try {
    const { id } = req.params;

    console.log('🔍 Payment receipt request:', {
      paymentId: id,
      userId: req.user?._id,
      userRole: req.user?.role
    });

    if (!mongoose.Types.ObjectId.isValid(id)) {
      console.log('❌ Invalid payment ID format:', id);
      return res.status(400).json({
        success: false,
        message: 'Invalid payment ID format'
      });
    }

    const payment = await Payment.findById(id)
      .populate('customerId', 'fullName name email phone address')
      .populate('contractId', 'contractNumber policyType vehicleDetails')
      .populate('policyId', 'policyNumber title category premium')
      .populate('processedBy', 'name email')
      .populate('notes.addedBy', 'name email');

    if (!payment) {
      console.log('❌ Payment not found:', id);
      return res.status(404).json({
        success: false,
        message: 'Payment not found'
      });
    }

    console.log('✅ Payment found:', {
      paymentId: payment._id,
      customerId: payment.customerId?._id,
      status: payment.status,
      amount: payment.amount
    });

    // Check access permissions
    if (req.user.role === 'customer') {
      const paymentCustomerId = payment.customerId?._id || payment.customer;
      const requestUserId = req.user._id;
      
      console.log('🔐 Access check:', {
        paymentCustomerId: paymentCustomerId?.toString(),
        requestUserId: requestUserId?.toString(),
        match: paymentCustomerId?.toString() === requestUserId?.toString()
      });

      if (paymentCustomerId?.toString() !== requestUserId?.toString()) {
        console.log('❌ Access denied - customer mismatch');
        return res.status(403).json({
          success: false,
          message: 'Access denied. You can only view your own payment receipts.'
        });
      }
    }

    console.log('✅ Payment receipt access granted');

    res.json({
      success: true,
      data: payment
    });
  } catch (error) {
    console.error('❌ Get payment error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch payment receipt',
      error: error.message
    });
  }
};
export const getCustomerPayments = async (req, res) => {
  try {
    const { customerId } = req.params;
    const { limit = 10, status } = req.query;
    if (req.user.role === 'customer' && customerId !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Access denied'
      });
    }

    const payments = await Payment.findByCustomer(customerId, { limit: parseInt(limit), status });

    res.json({
      success: true,
      data: payments
    });
  } catch (error) {
    console.error('Get customer payments error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch customer payments',
      error: error.message
    });
  }
};
export const getPolicyPayments = async (req, res) => {
  try {
    const { policyId } = req.params;

    const payments = await Payment.findByPolicy(policyId);
    if (req.user.role === 'customer' && payments.length > 0) {
      const firstPayment = payments[0];
      if (firstPayment.customerId._id.toString() !== req.user._id.toString()) {
        return res.status(403).json({
          success: false,
          message: 'Access denied'
        });
      }
    }

    res.json({
      success: true,
      data: payments
    });
  } catch (error) {
    console.error('Get policy payments error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch policy payments',
      error: error.message
    });
  }
};
export const getPaymentStats = async (req, res) => {
  try {
    const { startDate, endDate } = req.query;
    
    const dateRange = {};
    if (startDate) dateRange.start = startDate;
    if (endDate) dateRange.end = endDate;

    const stats = await Payment.getPaymentStats(dateRange);
    const recentPayments = await Payment.find()
      .populate('customerId', 'name email')
      .populate('policyId', 'policyNumber title')
      .sort({ createdAt: -1 })
      .limit(10);

    res.json({
      success: true,
      data: {
        statistics: stats[0] || {
          totalPayments: 0,
          totalRevenue: 0,
          byStatus: []
        },
        recentPayments
      }
    });
  } catch (error) {
    console.error('Get payment stats error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch payment statistics',
      error: error.message
    });
  }
};
export const addPaymentNote = async (req, res) => {
  try {
    const { id } = req.params;
    const { message } = req.body;

    if (!message) {
      return res.status(400).json({
        success: false,
        message: 'Note message is required'
      });
    }

    const payment = await Payment.findById(id);
    if (!payment) {
      return res.status(404).json({
        success: false,
        message: 'Payment not found'
      });
    }

    await payment.addNote(message, req.user._id);

    res.json({
      success: true,
      message: 'Note added successfully',
      data: payment
    });
  } catch (error) {
    console.error('Add payment note error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to add note',
      error: error.message
    });
  }
};
export const cancelPayment = async (req, res) => {
  try {
    const { id } = req.params;
    const { reason } = req.body;

    const payment = await Payment.findById(id);
    if (!payment) {
      return res.status(404).json({
        success: false,
        message: 'Payment not found'
      });
    }
    if (req.user.role === 'customer' && payment.customerId.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Access denied'
      });
    }
    if (payment.status !== 'pending') {
      return res.status(400).json({
        success: false,
        message: 'Only pending payments can be cancelled'
      });
    }

    payment.status = 'cancelled';
    payment.failureReason = reason || 'Cancelled by user';
    await payment.save();

    res.json({
      success: true,
      message: 'Payment cancelled successfully',
      data: payment
    });
  } catch (error) {
    console.error('Cancel payment error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to cancel payment',
      error: error.message
    });
  }
};