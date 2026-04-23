import EnhancedChapaPaymentService from '../../services/EnhancedChapaPaymentService.js';
import EnhancedPaymentService from '../../services/EnhancedPaymentService.js';
import Payment from '../../models/Payment.js';
import Contract from '../../models/Contract.js';
import PaymentReminder from '../../models/PaymentReminder.js';

/**
 * Customer Payment Controller
 * Handles payment initialization and processing for customers
 */

export const initializePayment = async (req, res) => {
  try {
    const { contractId, amount, description, paymentMethod = 'chapa' } = req.body;
    const customerId = req.user.id;

    // Validate required fields
    if (!contractId || !amount) {
      return res.status(400).json({
        success: false,
        message: 'Contract ID and amount are required'
      });
    }

    // Validate contract exists and belongs to customer
    const contract = await Contract.findOne({
      _id: contractId,
      customerId: customerId
    }).populate('customerId', 'fullName email phone');

    if (!contract) {
      return res.status(404).json({
        success: false,
        message: 'Contract not found or does not belong to you'
      });
    }

    // Check if Chapa service is configured
    const chapaService = new EnhancedChapaPaymentService();
    if (!chapaService.isServiceConfigured()) {
      return res.status(503).json({
        success: false,
        message: 'Payment service is temporarily unavailable. Please contact support.',
        code: 'PAYMENT_SERVICE_UNAVAILABLE'
      });
    }

    // Initialize payment with Chapa using the EnhancedChapaPaymentService expected shape
    const paymentInitPayload = {
      contractId,
      customerId,
      amount: parseFloat(amount),
      currency: 'ETB',
      description: description || `Payment for contract ${contract.contractNumber}`,
      callbackUrl: `${process.env.BACKEND_URL}/api/payments/chapa/callback`,
      returnUrl: `${process.env.FRONTEND_URL}/customer/payment-success`,
      ipAddress: req.ip,
      userAgent: req.get('User-Agent')
    };

    const result = await chapaService.initializePayment(paymentInitPayload);

    // Create payment record using the normalized result from the service
    const transactionRef = result.transactionReference || result.tx_ref || result.chapaData?.tx_ref || `VIMS-${Date.now()}-${Math.random().toString(36).substr(2,9)}`;
    const checkoutUrl = result.checkoutUrl || result.chapaData?.checkout_url || result.chapaData?.data?.checkout_url;

    const payment = new Payment({
      transactionId: transactionRef,
      contractId: contractId,
      customerId: customerId,
      amount: paymentInitPayload.amount,
      currency: paymentInitPayload.currency,
      paymentMethod: paymentMethod,
      status: 'pending',
      paymentGateway: 'chapa',
      paymentUrl: checkoutUrl,
      gatewayTransactionId: result.chapaData?.tx_ref || transactionRef,
      chapaReference: transactionRef,
      description: paymentInitPayload.description,
      metadata: {
        contractNumber: contract.contractNumber,
        customerName: contract.customerId.fullName,
        initializationResponse: result.chapaData || result
      }
    });

    await payment.save();

    res.status(200).json({
      success: true,
      message: 'Payment initialized successfully',
      data: {
        paymentUrl: checkoutUrl,
        transactionId: transactionRef,
        amount: paymentInitPayload.amount,
        currency: paymentInitPayload.currency,
        contractNumber: contract.contractNumber
      }
    });

  } catch (error) {
    console.error('Error initializing payment:', error);
    
    let errorMessage = 'Failed to initialize payment';
    let statusCode = 500;

    if (error.message.includes('not configured')) {
      errorMessage = 'Payment service is not configured. Please contact support.';
      statusCode = 503;
    } else if (error.message.includes('Contract not found')) {
      errorMessage = 'Contract not found';
      statusCode = 404;
    } else if (error.message.includes('validation')) {
      errorMessage = 'Invalid payment data provided';
      statusCode = 400;
    }

    res.status(statusCode).json({
      success: false,
      message: errorMessage,
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

export const initializeReminderPayment = async (req, res) => {
  try {
    const { reminderId, paymentMethod = 'chapa' } = req.body;
    const customerId = req.user.id;

    // Validate reminder exists and belongs to customer
    const reminder = await PaymentReminder.findOne({
      _id: reminderId,
      customerId: customerId,
      status: { $nin: ['paid', 'cancelled'] }
    }).populate('contractId').populate('customerId', 'fullName email phone');

    if (!reminder) {
      return res.status(404).json({
        success: false,
        message: 'Payment reminder not found or already processed'
      });
    }

    // Check if Chapa service is configured
    const chapaService = new EnhancedChapaPaymentService();
    if (!chapaService.isServiceConfigured()) {
      return res.status(503).json({
        success: false,
        message: 'Payment service is temporarily unavailable. Please contact support.',
        code: 'PAYMENT_SERVICE_UNAVAILABLE'
      });
    }

    // Initialize payment with Chapa
    const paymentData = {
      amount: reminder.paymentAmount,
      currency: 'ETB',
      email: reminder.customerId.email,
      first_name: reminder.customerId.fullName.split(' ')[0],
      last_name: reminder.customerId.fullName.split(' ').slice(1).join(' '),
      phone_number: reminder.customerId.phone,
      tx_ref: `VIMS-REM-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      callback_url: `${process.env.BACKEND_URL}/api/chapa-payments/callback`,
      return_url: `${process.env.FRONTEND_URL}/customer/payment-reminder-success`,
      description: `Payment for reminder ${reminder.reminderNumber}`,
      customization: {
        title: 'VIMS Payment Reminder',
        description: 'Vehicle Insurance Management System - Payment Reminder'
      },
      meta: {
        reminderId: reminderId,
        contractId: reminder.contractId._id,
        customerId: customerId,
        reminderNumber: reminder.reminderNumber
      }
    };

    const paymentResult = await chapaService.initializePayment(paymentData);

    // Create payment record
    const payment = new Payment({
      transactionId: paymentData.tx_ref,
      contractId: reminder.contractId._id,
      customerId: customerId,
      amount: paymentData.amount,
      currency: paymentData.currency,
      paymentMethod: paymentMethod,
      status: 'pending',
      paymentGateway: 'chapa',
      paymentUrl: paymentResult.data.checkout_url,
      gatewayTransactionId: paymentResult.data.tx_ref,
      chapaReference: paymentResult.data.tx_ref,
      description: paymentData.description,
      metadata: {
        reminderId: reminderId,
        reminderNumber: reminder.reminderNumber,
        contractNumber: reminder.contractId.contractNumber,
        customerName: reminder.customerId.fullName,
        initializationResponse: paymentResult.data
      }
    });

    await payment.save();

    // Update reminder status
    reminder.status = 'payment_initiated';
    reminder.paymentInitiatedAt = new Date();
    await reminder.save();

    res.status(200).json({
      success: true,
      message: 'Payment initialized successfully',
      data: {
        paymentUrl: paymentResult.data.checkout_url,
        transactionId: paymentData.tx_ref,
        amount: paymentData.amount,
        currency: paymentData.currency,
        reminderNumber: reminder.reminderNumber
      }
    });

  } catch (error) {
    console.error('Error initializing reminder payment:', error);
    
    let errorMessage = 'Failed to initialize payment';
    let statusCode = 500;

    if (error.message.includes('not configured')) {
      errorMessage = 'Payment service is not configured. Please contact support.';
      statusCode = 503;
    } else if (error.message.includes('not found')) {
      errorMessage = 'Payment reminder not found';
      statusCode = 404;
    }

    res.status(statusCode).json({
      success: false,
      message: errorMessage,
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

export const getPaymentStatus = async (req, res) => {
  try {
    const { transactionId } = req.params;
    const customerId = req.user.id;

    const payment = await Payment.findOne({
      transactionId: transactionId,
      customerId: customerId
    }).populate('contractId', 'contractNumber');

    if (!payment) {
      return res.status(404).json({
        success: false,
        message: 'Payment not found'
      });
    }

    res.status(200).json({
      success: true,
      data: {
        transactionId: payment.transactionId,
        status: payment.status,
        amount: payment.amount,
        currency: payment.currency,
        paymentMethod: payment.paymentMethod,
        contractNumber: payment.contractId?.contractNumber,
        createdAt: payment.createdAt,
        paidAt: payment.paidAt,
        description: payment.description
      }
    });

  } catch (error) {
    console.error('Error getting payment status:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get payment status',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

export const getCustomerPayments = async (req, res) => {
  try {
    const customerId = req.user.id;
    const { page = 1, limit = 10, status } = req.query;

    const query = { customerId };
    if (status) {
      query.status = status;
    }

    const payments = await Payment.find(query)
      .populate('contractId', 'contractNumber')
      .sort({ createdAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);

    const total = await Payment.countDocuments(query);

    res.status(200).json({
      success: true,
      data: payments,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / limit)
      }
    });

  } catch (error) {
    console.error('Error getting customer payments:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get payments',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};