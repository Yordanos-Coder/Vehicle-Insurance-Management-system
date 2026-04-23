import EnhancedChapaPaymentService from '../services/EnhancedChapaPaymentService.js';
import Contract from '../models/Contract.js';
import Payment from '../models/Payment.js';
import User from '../models/user.js';
import { PaymentReminderService } from '../services/PaymentReminderService.js';

let chapaService;
try {
  console.log('🔧 [ChapaController] Initializing Chapa Payment Service...');
  console.log('🔧 [ChapaController] Environment check:', {
    hasSecretKey: !!process.env.CHAPA_SECRET_KEY,
    hasPublicKey: !!process.env.CHAPA_PUBLIC_KEY,
    baseURL: process.env.CHAPA_BASE_URL || 'https://api.chapa.co/v1'
  });
  
  chapaService = new EnhancedChapaPaymentService();
  
  if (chapaService && chapaService.isServiceConfigured()) {
    console.log('✅ [ChapaController] Chapa payment service initialized successfully');
  } else {
    console.warn('⚠️ [ChapaController] Chapa service created but not configured (missing secret key)');
  }
} catch (error) {
  console.error('❌ [ChapaController] Chapa payment service initialization failed:', error.message);
  console.error('❌ [ChapaController] Error stack:', error.stack);
  chapaService = null;
}

export const initializePayment = async (req, res) => {
  try {
    console.log('🔵 [initializePayment] Starting payment initialization');
    console.log('📥 [initializePayment] Request body:', req.body);
    console.log('👤 [initializePayment] User:', { id: req.user?.id, email: req.user?.email, role: req.user?.role });
    
    const { contractId, amount, description } = req.body;
    const customerId = req.user.id;
    
    console.log('🔍 [initializePayment] Extracted data:', { contractId, amount, customerId, description });
    
    if (!contractId || !amount) {
      console.error('❌ [initializePayment] Missing required fields');
      return res.status(400).json({
        success: false,
        message: 'Contract ID and amount are required'
      });
    }
    
    console.log('🔎 [initializePayment] Finding contract...');
    const contract = await Contract.findOne({
      _id: contractId,
      customerId: customerId
    });

    if (!contract) {
      console.error('❌ [initializePayment] Contract not found or access denied');
      console.log('🔍 [initializePayment] Search criteria:', { _id: contractId, customerId });
      return res.status(404).json({
        success: false,
        message: 'Contract not found or access denied'
      });
    }
    
    console.log('✅ [initializePayment] Contract found:', {
      id: contract._id,
      number: contract.contractNumber,
      status: contract.status,
      customerId: contract.customerId
    });
    
    if (!['pending_payment', 'payment_pending', 'draft', 'premium_calculated', 'pending_review'].includes(contract.status)) {
      console.error('❌ [initializePayment] Contract not eligible for payment');
      console.log('📊 [initializePayment] Contract status:', contract.status);
      return res.status(400).json({
        success: false,
        message: 'Contract is not eligible for payment. Current status: ' + contract.status
      });
    }
    
    // Check if Chapa service is available
    if (!chapaService || !chapaService.isServiceConfigured()) {
      console.warn('⚠️ [initializePayment] Chapa service not configured - using test mode');
      
      // Create a mock payment record for testing
      const testPayment = await Payment.create({
        contractId,
        customerId,
        amount: parseFloat(amount),
        currency: 'ETB',
        description: description || `Payment for contract ${contract.contractNumber}`,
        status: 'pending',
        paymentMethod: 'chapa_test',
        transactionId: `TEST-${Date.now()}`,
        metadata: {
          testMode: true,
          note: 'Chapa service not configured - test payment created'
        }
      });
      
      console.log('✅ [initializePayment] Test payment created:', testPayment._id);
      
      // Return a test checkout URL
      const testCheckoutUrl = `${process.env.FRONTEND_URL}/customer/payments/test?paymentId=${testPayment._id}&amount=${amount}&contract=${contract.contractNumber}`;
      
      return res.status(200).json({
        success: true,
        message: 'Payment initialized in test mode (Chapa not configured)',
        data: {
          checkoutUrl: testCheckoutUrl,
          paymentId: testPayment._id,
          testMode: true
        }
      });
    }
    
    const paymentData = {
      contractId,
      customerId,
      amount: parseFloat(amount),
      currency: 'ETB',
      description: description || `Payment for contract ${contract.contractNumber}`,
      callbackUrl: `${process.env.BACKEND_URL}/api/payments/chapa/callback`,
      returnUrl: `${process.env.FRONTEND_URL}/customer/payments/success`,
      ipAddress: req.ip,
      userAgent: req.get('User-Agent'),
      deviceInfo: req.get('User-Agent')
    };
    
    console.log('📤 [initializePayment] Calling Chapa service with data:', paymentData);
    const result = await chapaService.initializePayment(paymentData);
    
    console.log('✅ [initializePayment] Payment initialized successfully');
    console.log('📋 [initializePayment] Result:', result);

    res.status(200).json({
      success: true,
      message: 'Payment initialized successfully',
      data: result
    });

  } catch (error) {
    console.error('❌ [initializePayment] Error:', error);
    console.error('📋 [initializePayment] Error stack:', error.stack);
    res.status(500).json({
      success: false,
      message: error.message || 'Failed to initialize payment'
    });
  }
};
export const verifyPayment = async (req, res) => {
  try {
    if (!chapaService || !chapaService.isServiceConfigured()) {
      return res.status(503).json({
        success: false,
        message: 'Payment service is currently unavailable. Please contact support.',
        error: 'PAYMENT_SERVICE_NOT_CONFIGURED'
      });
    }
    const { txRef } = req.params;

    if (!txRef) {
      return res.status(400).json({
        success: false,
        message: 'Transaction reference is required'
      });
    }
    const result = await chapaService.verifyPayment(txRef);

    res.status(200).json({
      success: result.success,
      message: result.success ? 'Payment verified successfully' : 'Payment verification failed',
      data: result
    });

  } catch (error) {
    console.error('Payment verification error:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Failed to verify payment'
    });
  }
};
export const getPaymentStatus = async (req, res) => {
  try {
    if (!chapaService || !chapaService.isServiceConfigured()) {
      return res.status(503).json({
        success: false,
        message: 'Payment service is currently unavailable. Please contact support.',
        error: 'PAYMENT_SERVICE_NOT_CONFIGURED'
      });
    }
    const { txRef } = req.params;
    const customerId = req.user.id;

    if (!txRef) {
      return res.status(400).json({
        success: false,
        message: 'Transaction reference is required'
      });
    }
    const result = await chapaService.getPaymentStatus(txRef);

    if (!result.found) {
      return res.status(404).json({
        success: false,
        message: 'Payment not found'
      });
    }
    if (result.payment.customerId.toString() !== customerId) {
      return res.status(403).json({
        success: false,
        message: 'Access denied'
      });
    }

    res.status(200).json({
      success: true,
      data: {
        status: result.status,
        amount: result.amount,
        currency: result.currency,
        paidAt: result.paidAt,
        transactionId: result.payment.transactionId
      }
    });

  } catch (error) {
    console.error('Get payment status error:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Failed to get payment status'
    });
  }
};
export const handleCallback = async (req, res) => {
  try {
    if (!chapaService || !chapaService.isServiceConfigured()) {
      return res.status(503).json({
        success: false,
        message: 'Payment service is currently unavailable. Please contact support.',
        error: 'PAYMENT_SERVICE_NOT_CONFIGURED'
      });
    }
    const webhookData = req.body;

    console.log('Chapa webhook received:', webhookData);
    const result = await chapaService.handleWebhook(webhookData);

    res.status(200).json({
      success: true,
      message: 'Webhook processed successfully'
    });

  } catch (error) {
    console.error('Webhook processing error:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Failed to process webhook'
    });
  }
};
export const getCustomerPayments = async (req, res) => {
  try {
    const customerId = req.user.id;
    const { status, limit = 20, page = 1 } = req.query;

    const query = { customerId };
    if (status) {
      query.status = status;
    }

    const skip = (page - 1) * limit;

    const payments = await Payment.find(query)
      .populate('contractId', 'contractNumber policyType vehicleDetails')
      .sort({ createdAt: -1 })
      .limit(parseInt(limit))
      .skip(skip);

    const total = await Payment.countDocuments(query);

    res.status(200).json({
      success: true,
      data: {
        payments,
        pagination: {
          total,
          page: parseInt(page),
          limit: parseInt(limit),
          pages: Math.ceil(total / limit)
        }
      }
    });

  } catch (error) {
    console.error('Get customer payments error:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Failed to get payments'
    });
  }
};
export const sendPaymentReminder = async (req, res) => {
  try {
    const { contractId, paymentDetails } = req.body;
    const staffId = req.user.id;
    if (!['staff', 'admin'].includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: 'Access denied'
      });
    }
    const contract = await Contract.findById(contractId);
    if (!contract) {
      return res.status(404).json({
        success: false,
        message: 'Contract not found'
      });
    }

    if (!['premium_calculated', 'payment_pending', 'pending_review'].includes(contract.status)) {
      return res.status(400).json({
        success: false,
        message: 'Contract must have premium calculated before sending payment reminder'
      });
    }
    const reminder = await PaymentReminderService.createPaymentReminder(
      contractId,
      staffId,
      paymentDetails
    );

    res.status(200).json({
      success: true,
      message: 'Payment reminder sent successfully',
      data: reminder
    });

  } catch (error) {
    console.error('Send payment reminder error:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Failed to send payment reminder'
    });
  }
};
export const getPaymentReminders = async (req, res) => {
  try {
    const { status, overdue, limit } = req.query;
    if (!['staff', 'admin'].includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: 'Access denied'
      });
    }

    const filters = {};
    if (status) filters.status = status;
    if (overdue === 'true') filters.overdue = true;
    if (limit) filters.limit = parseInt(limit);

    let reminders;
    if (req.user.role === 'admin') {

      reminders = await PaymentReminderService.getStaffPaymentReminders(null, filters);
    } else {

      reminders = await PaymentReminderService.getStaffPaymentReminders(req.user.id, filters);
    }

    res.status(200).json({
      success: true,
      data: reminders
    });

  } catch (error) {
    console.error('Get payment reminders error:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Failed to get payment reminders'
    });
  }
};
export const getAllPayments = async (req, res) => {
  try {

    if (req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Admin access required'
      });
    }

    const { status, limit = 50, page = 1, startDate, endDate } = req.query;

    const query = {};
    if (status) query.status = status;
    if (startDate && endDate) {
      query.createdAt = {
        $gte: new Date(startDate),
        $lte: new Date(endDate)
      };
    }

    const skip = (page - 1) * limit;

    const payments = await Payment.find(query)
      .populate('contractId', 'contractNumber policyType vehicleDetails')
      .populate('customerId', 'fullName email phone')
      .sort({ createdAt: -1 })
      .limit(parseInt(limit))
      .skip(skip);

    const total = await Payment.countDocuments(query);
    const stats = await Payment.aggregate([
      { $match: query },
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 },
          totalAmount: { $sum: '$amount' }
        }
      }
    ]);

    res.status(200).json({
      success: true,
      data: {
        payments,
        stats,
        pagination: {
          total,
          page: parseInt(page),
          limit: parseInt(limit),
          pages: Math.ceil(total / limit)
        }
      }
    });

  } catch (error) {
    console.error('Get all payments error:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Failed to get payments'
    });
  }
};
export const getCustomerPaymentReminders = async (req, res) => {
  try {
    const customerId = req.user.id;
    const { status } = req.query;

    const filters = {};
    if (status) filters.status = status;

    const reminders = await PaymentReminderService.getCustomerPaymentReminders(customerId, filters);

    res.status(200).json({
      success: true,
      data: reminders
    });

  } catch (error) {
    console.error('Get customer payment reminders error:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Failed to get payment reminders'
    });
  }
};
export const markReminderViewed = async (req, res) => {
  try {
    const { reminderId } = req.params;
    const customerId = req.user.id;

    const reminder = await PaymentReminderService.markReminderViewed(reminderId, customerId);

    if (!reminder) {
      return res.status(404).json({
        success: false,
        message: 'Payment reminder not found'
      });
    }

    res.status(200).json({
      success: true,
      message: 'Payment reminder marked as viewed',
      data: reminder
    });

  } catch (error) {
    console.error('Mark reminder viewed error:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Failed to mark reminder as viewed'
    });
  }
};