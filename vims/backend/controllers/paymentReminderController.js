import { PaymentReminderService } from '../services/PaymentReminderService.js';
import EnhancedPaymentService from '../services/EnhancedPaymentService.js';
import PaymentReminder from '../models/PaymentReminder.js';
import Contract from '../models/Contract.js';
import Payment from '../models/Payment.js';
export const createPaymentReminder = async (req, res) => {
  try {
    const { contractId, paymentDetails } = req.body;
    const staffId = req.user.id;

    // Validate input
    if (!contractId) {
      return res.status(400).json({ 
        success: false, 
        message: 'Contract ID is required' 
      });
    }

    if (!paymentDetails || !paymentDetails.amount || paymentDetails.amount <= 0) {
      return res.status(400).json({ 
        success: false, 
        message: 'Valid payment amount is required' 
      });
    }

    const contract = await Contract.findById(contractId).populate('customerId', 'fullName email phone');
    
    if (!contract) {
      return res.status(404).json({ 
        success: false, 
        message: 'Contract not found. The contract may have been deleted or the ID is incorrect.' 
      });
    }

    // Check if customer is assigned
    if (!contract.customerId) {
      return res.status(400).json({ 
        success: false, 
        message: 'This contract does not have a customer assigned. Please assign a customer to this contract before creating a payment reminder.',
        code: 'NO_CUSTOMER_ASSIGNED',
        details: {
          contractId: contract._id,
          contractNumber: contract.contractNumber || 'N/A',
          status: contract.status
        }
      });
    }

    // Check if customer has contact information
    if (!contract.customerId.email && !contract.customerId.phone) {
      return res.status(400).json({ 
        success: false, 
        message: 'Customer does not have email or phone number. Please update customer contact information before creating a payment reminder.',
        code: 'NO_CUSTOMER_CONTACT',
        details: {
          customerName: contract.customerId.fullName || 'Unknown',
          customerId: contract.customerId._id
        }
      });
    }

    // Check for existing active reminder
    const existingReminder = await PaymentReminder.findOne({ 
      contractId, 
      status: { $nin: ['paid', 'cancelled'] } 
    }).populate('staffId', 'fullName email');

    if (existingReminder) {
      return res.status(400).json({ 
        success: false, 
        message: 'An active payment reminder already exists for this contract. Please cancel or complete the existing reminder before creating a new one.',
        code: 'ACTIVE_REMINDER_EXISTS',
        details: {
          reminderNumber: existingReminder.reminderNumber,
          status: existingReminder.status,
          dueDate: existingReminder.dueDate,
          amount: existingReminder.paymentAmount,
          createdBy: existingReminder.staffId?.fullName || 'Unknown',
          createdAt: existingReminder.createdAt
        }
      });
    }

    const reminder = await PaymentReminderService.createPaymentReminder(
      contractId, 
      staffId, 
      paymentDetails
    );

    res.status(201).json({
      success: true,
      message: 'Payment reminder created and sent successfully',
      data: reminder
    });
  } catch (error) {
    console.error('Error creating payment reminder:', error);
    
    // Parse specific error messages
    let errorMessage = 'Failed to create payment reminder';
    let errorCode = 'CREATION_FAILED';
    
    if (error.message.includes('customer')) {
      errorMessage = 'Contract does not have a valid customer assigned. Please assign a customer first.';
      errorCode = 'NO_CUSTOMER';
    } else if (error.message.includes('Contract not found')) {
      errorMessage = 'Selected contract not found';
      errorCode = 'CONTRACT_NOT_FOUND';
    } else if (error.message.includes('Active payment reminder already exists')) {
      errorMessage = 'Active payment reminder already exists for this contract';
      errorCode = 'DUPLICATE_REMINDER';
    } else if (error.message.includes('Payment amount must be specified')) {
      errorMessage = 'Payment amount is required. The contract does not have a calculated premium.';
      errorCode = 'NO_PREMIUM_AMOUNT';
    } else if (error.message.includes('No outstanding amount')) {
      errorMessage = 'This contract has no outstanding balance. Payment reminder cannot be created.';
      errorCode = 'NO_OUTSTANDING_BALANCE';
    }
    
    res.status(500).json({
      success: false,
      message: errorMessage,
      error: error.message,
      code: errorCode
    });
  }
};
export const getStaffPaymentReminders = async (req, res) => {
  try {
    const staffId = req.user.id;
    const { status, overdue, limit } = req.query;

    const filters = {};
    if (status) filters.status = status;
    if (overdue === 'true') filters.overdue = true;
    if (limit) filters.limit = parseInt(limit);

    const reminders = await PaymentReminderService.getStaffPaymentReminders(staffId, filters);

    res.json({
      success: true,
      data: reminders,
      count: reminders.length
    });
  } catch (error) {
    console.error('Error getting staff payment reminders:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get payment reminders',
      error: error.message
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

    res.json({
      success: true,
      data: reminders,
      count: reminders.length
    });
  } catch (error) {
    console.error('Error getting customer payment reminders:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get payment reminders',
      error: error.message
    });
  }
};
export const getPaymentReminderDetails = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;
    const userRole = req.user.role;

    let query = { _id: id };
    if (userRole === 'customer') {
      query.customerId = userId;
    }

    else if (userRole === 'staff') {
      query.staffId = userId;
    }
    const reminder = await PaymentReminder.findOne(query)
      .populate('contractId')
      .populate('customerId', 'fullName email phone')
      .populate('staffId', 'fullName email phone');

    if (!reminder) {
      return res.status(404).json({
        success: false,
        message: 'Payment reminder not found'
      });
    }
    if (userRole === 'customer' && reminder.status === 'sent') {
      await PaymentReminderService.markReminderViewed(id, userId);
    }

    res.json({
      success: true,
      data: reminder
    });
  } catch (error) {
    console.error('Error getting payment reminder details:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get payment reminder details',
      error: error.message
    });
  }
};
export const processPayment = async (req, res) => {
  try {
    const { reminderId } = req.params;
    const { amount, notes, paymentMethod, transactionId } = req.body;
    const customerId = req.user.id;

    console.log('🔄 Processing payment request:', {
      reminderId,
      amount,
      paymentMethod,
      customerId
    });
    
    const reminder = await PaymentReminder.findOne({ 
      _id: reminderId, 
      customerId 
    });

    if (!reminder) {
      return res.status(404).json({
        success: false,
        message: 'Payment reminder not found or does not belong to you',
        code: 'REMINDER_NOT_FOUND'
      });
    }
    
    const requiredAmount = reminder.paymentAmount - (reminder.paidAmount || 0);
    
    // For test payments, allow any amount
    const isTestPayment = paymentMethod === 'chapa_test' || paymentMethod === 'test';
    
    if (!isTestPayment && Math.abs(parseFloat(amount) - requiredAmount) > 0.01) {
      console.log('❌ Payment amount mismatch:', {
        providedAmount: parseFloat(amount),
        requiredAmount: requiredAmount,
        difference: Math.abs(parseFloat(amount) - requiredAmount)
      });
      return res.status(400).json({
        success: false,
        message: `Payment amount must be exactly ${requiredAmount.toLocaleString()} ETB. Partial payments are not allowed.`,
        code: 'AMOUNT_MISMATCH',
        data: {
          providedAmount: parseFloat(amount),
          requiredAmount: requiredAmount
        }
      });
    }
    
    // Handle test payments directly
    if (isTestPayment) {
      console.log('🧪 Processing TEST payment - no real transaction');
      
      const paymentData = {
        reminderId,
        paymentMethod: 'chapa_test',
        transactionId: transactionId || `TEST-${Date.now()}`,
        amount: parseFloat(amount),
        notes: notes || 'Test mode payment - no real transaction'
      };
      
      const payment = await PaymentReminderService.processPayment(paymentData);
      
      console.log('✅ Test payment processed successfully');
      
      return res.json({
        success: true,
        message: 'Test payment processed successfully',
        data: {
          payment,
          testMode: true
        }
      });
    }
    
    // Handle real Chapa payments
    const enhancedPaymentService = new EnhancedPaymentService();
    
    const paymentData = {
      reminderId,
      paymentMethod: paymentMethod || 'chapa',
      amount: requiredAmount,
      notes,
      customerData: {
        customerId,
        ipAddress: req.ip,
        userAgent: req.get('User-Agent'),
        timestamp: new Date()
      }
    };

    const result = await enhancedPaymentService.processPayment(paymentData);

    if (result.success) {
      console.log('✅ Chapa payment processed successfully:', result.transactionId);
      if (result.payment.requiresRedirect && result.payment.chapaCheckoutUrl) {
        return res.json({
          success: true,
          message: 'Payment initialized successfully',
          data: {
            payment: result.payment,
            checkoutUrl: result.payment.chapaCheckoutUrl,
            requiresRedirect: true
          }
        });
      }
      return res.json({
        success: true,
        message: result.message,
        data: {
          payment: result.payment,
          transactionId: result.transactionId,
          status: result.status
        }
      });
    } else {
      console.error('❌ Chapa payment processing failed:', result.error);
      
      return res.status(400).json({
        success: false,
        message: result.error,
        details: result.details,
        code: result.code
      });
    }

  } catch (error) {
    console.error('❌ Payment processing error:', error);
    
    res.status(500).json({
      success: false,
      message: 'Payment processing failed. Please try again or contact support if the problem persists.',
      error: error.message,
      code: 'INTERNAL_SERVER_ERROR'
    });
  }
};
export const resendPaymentReminder = async (req, res) => {
  try {
    const { id } = req.params;
    const staffId = req.user.id;
    const reminder = await PaymentReminder.findOne({ 
      _id: id, 
      staffId 
    });

    if (!reminder) {
      return res.status(404).json({
        success: false,
        message: 'Payment reminder not found'
      });
    }

    if (reminder.status === 'paid') {
      return res.status(400).json({
        success: false,
        message: 'Cannot resend reminder for paid contract'
      });
    }

    await PaymentReminderService.sendPaymentReminder(id);

    res.json({
      success: true,
      message: 'Payment reminder resent successfully'
    });
  } catch (error) {
    console.error('Error resending payment reminder:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to resend payment reminder',
      error: error.message
    });
  }
};
export const getPaymentStatistics = async (req, res) => {
  try {
    const userRole = req.user.role;
    const userId = req.user.id;

    let matchQuery = {};
    if (userRole === 'staff') {
      matchQuery.staffId = userId;
    }

    const stats = await PaymentReminder.aggregate([
      { $match: matchQuery },
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 },
          totalAmount: { $sum: '$paymentAmount' }
        }
      }
    ]);
    const overdueCount = await PaymentReminder.countDocuments({
      ...matchQuery,
      dueDate: { $lt: new Date() },
      status: { $nin: ['paid', 'cancelled'] }
    });
    const recentPayments = await Payment.find()
      .populate('contractId', 'contractNumber')
      .populate('customerId', 'fullName')
      .sort({ paymentDate: -1 })
      .limit(10);

    res.json({
      success: true,
      data: {
        statusStats: stats,
        overdueCount,
        recentPayments
      }
    });
  } catch (error) {
    console.error('Error getting payment statistics:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get payment statistics',
      error: error.message
    });
  }
};
export const checkContractReminderStatus = async (req, res) => {
  try {
    const { contractId } = req.params;
    const userRole = req.user.role;
    const userId = req.user.id;
    const contract = await Contract.findById(contractId);
    if (!contract) {
      return res.status(404).json({
        success: false,
        message: 'Contract not found'
      });
    }
    if (userRole === 'customer' && contract.customerId.toString() !== userId) {
      return res.status(403).json({
        success: false,
        message: 'Access denied'
      });
    }

    if (userRole === 'staff' && contract.staffId && contract.staffId.toString() !== userId) {
      return res.status(403).json({
        success: false,
        message: 'Access denied'
      });
    }
    const reminders = await PaymentReminderService.getContractReminders(contractId);
    const hasActiveReminder = await PaymentReminderService.hasActiveReminder(contractId);

    res.json({
      success: true,
      data: {
        contractId,
        hasActiveReminder,
        reminders,
        totalReminders: reminders.length,
        activeReminders: reminders.filter(r => !['paid', 'cancelled'].includes(r.status)).length
      }
    });
  } catch (error) {
    console.error('Error checking contract reminder status:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to check contract reminder status',
      error: error.message
    });
  }
};
export const sendOverdueReminders = async (req, res) => {
  try {
    const count = await PaymentReminderService.sendOverdueReminders();

    res.json({
      success: true,
      message: `Sent ${count} overdue payment reminders`,
      data: { count }
    });
  } catch (error) {
    console.error('Error sending overdue reminders:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to send overdue reminders',
      error: error.message
    });
  }
};
export const initializeChapaPayment = async (req, res) => {
  try {
    const { reminderId } = req.params;
    const { amount, customerData } = req.body;
    const customerId = req.user.id;

    console.log('🔄 Initializing Chapa payment:', { reminderId, amount, customerId });
    const reminder = await PaymentReminder.findOne({ 
      _id: reminderId, 
      customerId 
    });

    if (!reminder) {
      return res.status(404).json({
        success: false,
        message: 'Payment reminder not found or does not belong to you',
        code: 'REMINDER_NOT_FOUND'
      });
    }
    const enhancedPaymentService = new EnhancedPaymentService();
    
    const paymentData = {
      reminderId,
      paymentMethod: 'chapa',
      amount: parseFloat(amount),
      customerData: {
        ...customerData,
        customerId,
        ipAddress: req.ip,
        userAgent: req.get('User-Agent'),
        timestamp: new Date()
      }
    };

    const result = await enhancedPaymentService.processPayment(paymentData);

    if (result.success) {
      console.log('✅ Chapa payment initialized successfully');
      
      return res.json({
        success: true,
        message: 'Payment initialized successfully',
        data: {
          payment: result.payment,
          checkoutUrl: result.payment.chapaCheckoutUrl,
          transactionReference: result.payment.transactionId,
          requiresRedirect: true
        }
      });
    } else {
      console.error('❌ Chapa payment initialization failed:', result.error);
      
      return res.status(400).json({
        success: false,
        message: result.error,
        details: result.details,
        code: result.code
      });
    }

  } catch (error) {
    console.error('❌ Chapa payment initialization error:', error);
    
    res.status(500).json({
      success: false,
      message: 'Payment initialization failed due to a server error. Please try again.',
      error: error.message,
      code: 'CHAPA_INIT_FAILED'
    });
  }
};
export const verifyChapaPayment = async (req, res) => {
  try {
    const { txRef } = req.params;

    console.log('🔍 Verifying Chapa payment:', txRef);

    if (!txRef) {
      return res.status(400).json({
        success: false,
        message: 'Transaction reference is required',
        code: 'MISSING_TX_REF'
      });
    }
    const enhancedPaymentService = new EnhancedPaymentService();
    const result = await enhancedPaymentService.verifyPaymentStatus(txRef);

    if (result.found) {
      console.log('✅ Payment verification completed:', result.status);
      
      return res.json({
        success: result.verified,
        message: result.verified ? 'Payment verified successfully' : 'Payment verification pending',
        data: {
          payment: result.payment,
          status: result.status,
          verified: result.verified
        }
      });
    } else {
      console.log('❌ Payment not found for verification:', txRef);
      
      return res.status(404).json({
        success: false,
        message: 'Payment not found',
        code: 'PAYMENT_NOT_FOUND'
      });
    }

  } catch (error) {
    console.error('❌ Payment verification error:', error);
    
    res.status(500).json({
      success: false,
      message: 'Payment verification failed due to a server error',
      error: error.message,
      code: 'VERIFICATION_FAILED'
    });
  }
};
export const chapaWebhookCallback = async (req, res) => {
  try {
    const webhookData = req.body;
    
    console.log('🔔 Chapa webhook received:', webhookData);

    if (!webhookData.tx_ref) {
      console.error('❌ Webhook missing transaction reference');
      return res.status(400).json({
        success: false,
        message: 'Transaction reference is required'
      });
    }
    const enhancedPaymentService = new EnhancedPaymentService();
    const result = await enhancedPaymentService.verifyPaymentStatus(webhookData.tx_ref);

    console.log('✅ Webhook processed successfully:', result);

    res.json({
      success: true,
      message: 'Webhook processed successfully',
      data: result
    });
  } catch (error) {
    console.error('❌ Webhook processing error:', error);
    
    res.status(500).json({
      success: false,
      message: 'Webhook processing failed',
      error: error.message
    });
  }
};