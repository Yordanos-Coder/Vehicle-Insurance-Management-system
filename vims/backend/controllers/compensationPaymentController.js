import CompensationPaymentService from '../services/CompensationPaymentService.js';
import CompensationPayment from '../models/CompensationPayment.js';

/**
 * Initiate a new compensation payment
 */
export const initiateCompensationPayment = async (req, res) => {
  try {
    const adminId = req.user._id;
    const paymentData = req.body;

    const result = await CompensationPaymentService.initiatePayment(paymentData, adminId);

    return res.status(201).json(result);
  } catch (error) {
    console.error('Error initiating compensation payment:', error);
    
    // Check if error has existing payment info
    if (error.existingPaymentId) {
      return res.status(409).json({
        success: false,
        message: error.message || 'A payment is already in progress for this accident',
        existingPaymentId: error.existingPaymentId,
        existingPayment: error.existingPayment,
        action: 'USE_EXISTING'
      });
    }
    
    return res.status(500).json({
      success: false,
      message: error.message || 'Failed to initiate compensation payment'
    });
  }
};

/**
 * Approve a compensation payment
 */
export const approveCompensationPayment = async (req, res) => {
  try {
    const { paymentId } = req.params;
    const { comments } = req.body;
    const adminId = req.user._id;

    const result = await CompensationPaymentService.approvePayment(paymentId, adminId, comments);

    return res.status(200).json(result);
  } catch (error) {
    console.error('Error approving compensation payment:', error);
    return res.status(500).json({
      success: false,
      message: error.message || 'Failed to approve compensation payment'
    });
  }
};

/**
 * Reject a compensation payment
 */
export const rejectCompensationPayment = async (req, res) => {
  try {
    const { paymentId } = req.params;
    const { reason } = req.body;
    const adminId = req.user._id;

    if (!reason) {
      return res.status(400).json({
        success: false,
        message: 'Rejection reason is required'
      });
    }

    const payment = await CompensationPayment.findById(paymentId);

    if (!payment) {
      return res.status(404).json({
        success: false,
        message: 'Payment not found'
      });
    }

    await payment.reject(adminId, reason);

    return res.status(200).json({
      success: true,
      data: payment,
      message: 'Payment rejected successfully'
    });
  } catch (error) {
    console.error('Error rejecting compensation payment:', error);
    return res.status(500).json({
      success: false,
      message: error.message || 'Failed to reject compensation payment'
    });
  }
};

/**
 * Process payment through Chapa
 */
export const processPaymentThroughChapa = async (req, res) => {
  try {
    const { paymentId } = req.params;
    const adminId = req.user._id;

    const result = await CompensationPaymentService.processPaymentThroughChapa(paymentId, adminId);

    return res.status(200).json(result);
  } catch (error) {
    console.error('Error processing payment through Chapa:', error);
    return res.status(500).json({
      success: false,
      message: error.message || 'Failed to process payment through Chapa'
    });
  }
};

/**
 * Handle Chapa callback/webhook
 */
export const handleChapaCallback = async (req, res) => {
  try {
    const callbackData = req.body;

    console.log('Received Chapa callback:', callbackData);

    const result = await CompensationPaymentService.handleChapaCallback(callbackData);

    return res.status(200).json(result);
  } catch (error) {
    console.error('Error handling Chapa callback:', error);
    return res.status(500).json({
      success: false,
      message: error.message || 'Failed to handle Chapa callback'
    });
  }
};

/**
 * Verify payment status
 */
export const verifyPayment = async (req, res) => {
  try {
    const { paymentId } = req.params;

    const result = await CompensationPaymentService.verifyPayment(paymentId);

    return res.status(200).json(result);
  } catch (error) {
    console.error('Error verifying payment:', error);
    return res.status(500).json({
      success: false,
      message: error.message || 'Failed to verify payment'
    });
  }
};

/**
 * Get payment details
 */
export const getPaymentDetails = async (req, res) => {
  try {
    const { paymentId } = req.params;

    const result = await CompensationPaymentService.getPaymentDetails(paymentId);

    return res.status(200).json(result);
  } catch (error) {
    console.error('Error getting payment details:', error);
    return res.status(500).json({
      success: false,
      message: error.message || 'Failed to get payment details'
    });
  }
};

/**
 * Get all compensation payments
 */
export const getAllCompensationPayments = async (req, res) => {
  try {
    const filters = {
      status: req.query.status,
      customerId: req.query.customerId,
      claimId: req.query.claimId,
      startDate: req.query.startDate,
      endDate: req.query.endDate,
      page: parseInt(req.query.page) || 1,
      limit: parseInt(req.query.limit) || 20
    };

    const result = await CompensationPaymentService.getAllPayments(filters);

    return res.status(200).json(result);
  } catch (error) {
    console.error('Error getting all compensation payments:', error);
    return res.status(500).json({
      success: false,
      message: error.message || 'Failed to get compensation payments'
    });
  }
};

/**
 * Get pending approvals
 */
export const getPendingApprovals = async (req, res) => {
  try {
    const payments = await CompensationPayment.getPendingApprovals();

    return res.status(200).json({
      success: true,
      data: payments,
      count: payments.length
    });
  } catch (error) {
    console.error('Error getting pending approvals:', error);
    return res.status(500).json({
      success: false,
      message: error.message || 'Failed to get pending approvals'
    });
  }
};

/**
 * Get payment statistics
 */
export const getPaymentStatistics = async (req, res) => {
  try {
    const dateRange = {
      start: req.query.startDate,
      end: req.query.endDate
    };

    const result = await CompensationPaymentService.getPaymentStatistics(dateRange);

    return res.status(200).json(result);
  } catch (error) {
    console.error('Error getting payment statistics:', error);
    return res.status(500).json({
      success: false,
      message: error.message || 'Failed to get payment statistics'
    });
  }
};

/**
 * Get customer's compensation payments
 */
export const getCustomerPayments = async (req, res) => {
  try {
    const customerId = req.user._id;
    const { status, limit } = req.query;

    const payments = await CompensationPayment.findByCustomer(customerId, {
      status,
      limit: limit ? parseInt(limit) : undefined
    });

    return res.status(200).json({
      success: true,
      data: payments,
      count: payments.length
    });
  } catch (error) {
    console.error('Error getting customer payments:', error);
    return res.status(500).json({
      success: false,
      message: error.message || 'Failed to get customer payments'
    });
  }
};

/**
 * Cancel a compensation payment
 */
export const cancelCompensationPayment = async (req, res) => {
  try {
    const { paymentId } = req.params;
    const { reason } = req.body;
    const adminId = req.user._id;

    if (!reason) {
      return res.status(400).json({
        success: false,
        message: 'Cancellation reason is required'
      });
    }

    const payment = await CompensationPayment.findById(paymentId);

    if (!payment) {
      return res.status(404).json({
        success: false,
        message: 'Payment not found'
      });
    }

    if (['completed', 'cancelled'].includes(payment.status)) {
      return res.status(400).json({
        success: false,
        message: `Cannot cancel a ${payment.status} payment`
      });
    }

    await payment.cancel(adminId, reason);

    return res.status(200).json({
      success: true,
      data: payment,
      message: 'Payment cancelled successfully'
    });
  } catch (error) {
    console.error('Error cancelling compensation payment:', error);
    return res.status(500).json({
      success: false,
      message: error.message || 'Failed to cancel compensation payment'
    });
  }
};

/**
 * Add note to payment
 */
export const addPaymentNote = async (req, res) => {
  try {
    const { paymentId } = req.params;
    const { note } = req.body;
    const userId = req.user._id;

    if (!note) {
      return res.status(400).json({
        success: false,
        message: 'Note is required'
      });
    }

    const payment = await CompensationPayment.findById(paymentId);

    if (!payment) {
      return res.status(404).json({
        success: false,
        message: 'Payment not found'
      });
    }

    await payment.addNote(note, userId);

    return res.status(200).json({
      success: true,
      data: payment,
      message: 'Note added successfully'
    });
  } catch (error) {
    console.error('Error adding payment note:', error);
    return res.status(500).json({
      success: false,
      message: error.message || 'Failed to add payment note'
    });
  }
};

export default {
  initiateCompensationPayment,
  approveCompensationPayment,
  rejectCompensationPayment,
  processPaymentThroughChapa,
  handleChapaCallback,
  verifyPayment,
  getPaymentDetails,
  getAllCompensationPayments,
  getPendingApprovals,
  getPaymentStatistics,
  getCustomerPayments,
  cancelCompensationPayment,
  addPaymentNote
};
