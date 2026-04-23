import axios from 'axios';
import crypto from 'crypto';
import Contract from '../models/Contract.js';
import Payment from '../models/Payment.js';
import PaymentTransaction from '../models/PaymentTransaction.js';
import User from '../models/user.js';
import Notification from '../models/Notification.js';
import EmailService from './EmailService.js';
import SMSService from './SMSService.js';

/**
 * Enhanced Chapa Payment Service with comprehensive logging and verification
 * Implements end-to-end payment flow with backend verification
 */
class EnhancedChapaPaymentService {
  constructor() {
    this.secretKey = process.env.CHAPA_SECRET_KEY;
    this.publicKey = process.env.CHAPA_PUBLIC_KEY;
    this.baseURL = process.env.CHAPA_BASE_URL || 'https://api.chapa.co/v1';
    this.frontendURL = process.env.FRONTEND_URL || 'http://localhost:3000';
    this.isConfigured = !!this.secretKey;
    
    if (!this.secretKey) {
      console.warn('⚠️ WARNING: Chapa secret key not configured - payment functionality will be disabled');
      console.log('ℹ️ To enable payments, set CHAPA_SECRET_KEY in your environment variables');
    } else {
      console.log('✅ Enhanced Chapa Payment Service initialized', {
        baseURL: this.baseURL,
        frontendURL: this.frontendURL,
        hasSecretKey: !!this.secretKey,
        hasPublicKey: !!this.publicKey
      });
    }
  }

  /**
   * Check if the service is properly configured
   */
  isServiceConfigured() {
    return this.isConfigured;
  }

  /**
   * Throw error if service is not configured
   */
  requireConfiguration() {
    if (!this.isConfigured) {
      throw new Error('Chapa payment service is not configured. Please set CHAPA_SECRET_KEY environment variable.');
    }
  }

  /**
   * Generate unique transaction reference
   */
  generateTransactionReference() {
    const timestamp = Date.now();
    const random = Math.floor(Math.random() * 10000).toString().padStart(4, '0');
    const ref = `VIMS-${timestamp}-${random}`;
    console.log('🔑 Generated transaction reference:', ref);
    return ref;
  }

  /**
   * Log payment flow step
   */
  logPaymentStep(step, data) {
    const logEntry = {
      timestamp: new Date().toISOString(),
      step,
      data
    };
    console.log(`📝 [PAYMENT FLOW] ${step}:`, JSON.stringify(logEntry, null, 2));
    return logEntry;
  }

  /**
   * Initialize payment with Chapa - Step 1
   */
  async initializePayment(paymentData) {
    this.requireConfiguration(); // Check if service is configured
    
    const startTime = Date.now();
    this.logPaymentStep('INITIALIZE_START', { paymentData });

    try {
      const {
        contractId,
        customerId,
        amount,
        currency = 'ETB',
        description,
        callbackUrl,
        returnUrl
      } = paymentData;
      if (!contractId || !customerId || !amount) {
        throw new Error('Missing required payment data: contractId, customerId, or amount');
      }

      this.logPaymentStep('VALIDATE_INPUT', { contractId, customerId, amount, currency });
      const contract = await Contract.findById(contractId).populate('customerId');
      if (!contract) {
        throw new Error(`Contract not found: ${contractId}`);
      }

      const customer = await User.findById(customerId);
      if (!customer) {
        throw new Error(`Customer not found: ${customerId}`);
      }

      this.logPaymentStep('FETCH_DATA', {
        contract: {
          id: contract._id,
          number: contract.contractNumber,
          status: contract.status
        },
        customer: {
          id: customer._id,
          email: customer.email,
          phone: customer.phone
        }
      });
      const txRef = this.generateTransactionReference();
      const chapaPayload = {
        amount: parseFloat(amount),
        currency: currency,
        email: customer.email,
        first_name: customer.fullName?.split(' ')[0] || 'Customer',
        last_name: customer.fullName?.split(' ').slice(1).join(' ') || '',
        phone_number: customer.phone || '',
        tx_ref: txRef,
        callback_url: callbackUrl || `${process.env.BACKEND_URL}/api/payments/chapa/callback`,
        return_url: returnUrl || `${this.frontendURL}/customer/payments/success`,
        description: description || `Payment for contract ${contract.contractNumber}`,
        customization: {
          title: 'VIMS Insurance',
          description: `Contract: ${contract.contractNumber}`
        },
        meta: {
          contract_id: contractId,
          customer_id: customerId,
          contract_number: contract.contractNumber
        }
      };

      this.logPaymentStep('CHAPA_REQUEST_PREPARED', {
        url: `${this.baseURL}/transaction/initialize`,
        payload: chapaPayload
      });
      const response = await axios.post(
        `${this.baseURL}/transaction/initialize`,
        chapaPayload,
        {
          headers: {
            'Authorization': `Bearer ${this.secretKey}`,
            'Content-Type': 'application/json'
          }
        }
      );

      this.logPaymentStep('CHAPA_RESPONSE_RECEIVED', {
        status: response.status,
        data: response.data
      });

      if (response.data.status !== 'success') {
        throw new Error(`Chapa initialization failed: ${response.data.message}`);
      }
      const payment = new Payment({
        transactionId: txRef,
        customerId: customerId,
        contractId: contractId,
        amount: amount,
        currency: currency,
        paymentMethod: 'chapa',
        paymentType: 'premium',
        status: 'pending',
        chapaTransactionId: response.data.data.tx_ref,
        chapaReference: txRef,
        gatewayResponse: response.data,
        description: description || `Payment for contract ${contract.contractNumber}`,
        metadata: {
          ipAddress: paymentData.ipAddress,
          userAgent: paymentData.userAgent,
          deviceInfo: paymentData.deviceInfo,
          initializationTime: new Date().toISOString(),
          checkoutUrl: response.data.data.checkout_url
        }
      });

      await payment.save();

      this.logPaymentStep('PAYMENT_RECORD_CREATED', {
        paymentId: payment._id,
        transactionId: txRef,
        status: payment.status
      });
      await Contract.findByIdAndUpdate(contractId, {
        status: 'pending_payment',
        'workflow.paymentInitiatedAt': new Date()
      });

      this.logPaymentStep('CONTRACT_UPDATED', {
        contractId,
        newStatus: 'pending_payment'
      });

      const duration = Date.now() - startTime;
      this.logPaymentStep('INITIALIZE_COMPLETE', {
        duration: `${duration}ms`,
        paymentId: payment._id,
        transactionReference: txRef,
        checkoutUrl: response.data.data.checkout_url
      });

      return {
        success: true,
        paymentId: payment._id,
        transactionReference: txRef,
        checkoutUrl: response.data.data.checkout_url,
        chapaData: response.data.data
      };

    } catch (error) {
      this.logPaymentStep('INITIALIZE_ERROR', {
        error: error.message,
        stack: error.stack,
        response: error.response?.data
      });

      if (error.response) {
        const chapaError = error.response.data?.message || error.response.data?.error || 'Unknown Chapa error';
        throw new Error(`Chapa API Error (${error.response.status}): ${chapaError}`);
      } else if (error.request) {
        throw new Error('Failed to connect to Chapa API - Network error');
      } else {
        throw new Error(`Payment initialization failed: ${error.message}`);
      }
    }
  }

  /**
   * Verify payment with Chapa - Step 2 (Backend verification)
   */
  async verifyPayment(txRef) {
    this.requireConfiguration(); // Check if service is configured
    
    const startTime = Date.now();
    this.logPaymentStep('VERIFY_START', { txRef });

    try {
      if (!txRef) {
        throw new Error('Transaction reference is required');
      }
      this.logPaymentStep('CHAPA_VERIFY_REQUEST', {
        url: `${this.baseURL}/transaction/verify/${txRef}`
      });

      const response = await axios.get(
        `${this.baseURL}/transaction/verify/${txRef}`,
        {
          headers: {
            'Authorization': `Bearer ${this.secretKey}`,
            'Content-Type': 'application/json'
          }
        }
      );

      this.logPaymentStep('CHAPA_VERIFY_RESPONSE', {
        status: response.status,
        data: response.data
      });

      if (response.data.status !== 'success') {
        throw new Error(`Payment verification failed: ${response.data.message}`);
      }

      const chapaTransaction = response.data.data;
      
      this.logPaymentStep('CHAPA_TRANSACTION_DATA', {
        status: chapaTransaction.status,
        amount: chapaTransaction.amount,
        currency: chapaTransaction.currency,
        reference: chapaTransaction.reference
      });
      const payment = await Payment.findOne({
        $or: [
          { chapaReference: txRef },
          { transactionId: txRef },
          { chapaTransactionId: txRef }
        ]
      }).populate('contractId').populate('customerId');

      if (!payment) {
        this.logPaymentStep('PAYMENT_NOT_FOUND', { txRef });
        throw new Error('Payment record not found in database');
      }

      this.logPaymentStep('PAYMENT_FOUND', {
        paymentId: payment._id,
        currentStatus: payment.status,
        amount: payment.amount
      });
      let paymentStatus = 'failed';
      let contractStatus = 'pending_payment';

      if (chapaTransaction.status === 'success') {
        paymentStatus = 'completed';
        contractStatus = 'paid';
        payment.paidAt = new Date();
        payment.gatewayTransactionId = chapaTransaction.reference;
        
        this.logPaymentStep('PAYMENT_SUCCESS', {
          paymentId: payment._id,
          chapaStatus: chapaTransaction.status,
          newStatus: paymentStatus
        });
      } else if (chapaTransaction.status === 'pending') {
        paymentStatus = 'processing';
        
        this.logPaymentStep('PAYMENT_PROCESSING', {
          paymentId: payment._id,
          chapaStatus: chapaTransaction.status
        });
      } else {
        paymentStatus = 'failed';
        payment.failureReason = chapaTransaction.message || 'Payment failed';
        
        this.logPaymentStep('PAYMENT_FAILED', {
          paymentId: payment._id,
          chapaStatus: chapaTransaction.status,
          reason: payment.failureReason
        });
      }
      payment.status = paymentStatus;
      payment.paymentStatus = paymentStatus;
      payment.gatewayResponse = chapaTransaction;
      payment.metadata = {
        ...payment.metadata,
        verificationTime: new Date().toISOString(),
        chapaVerificationData: chapaTransaction
      };
      await payment.save();

      this.logPaymentStep('PAYMENT_UPDATED', {
        paymentId: payment._id,
        status: paymentStatus
      });
      if (paymentStatus === 'completed') {
        // Auto-approve contract after payment completion
        const policyCount = await Contract.countDocuments({ status: 'approved' });
        const policyNumber = `POL-${Date.now()}-${(policyCount + 1).toString().padStart(4, '0')}`;
        
        await Contract.findByIdAndUpdate(payment.contractId._id, {
          status: 'approved', // Auto-approve instead of just 'paid'
          'workflow.paidAt': new Date(),
          'workflow.approvedAt': new Date(),
          'paymentDetails.status': 'verified',
          'paymentDetails.paymentId': payment._id,
          'paymentDetails.verifiedAt': new Date(),
          policyNumber: policyNumber,
          approvedAt: new Date(),
          adminDecision: {
            decision: 'approved',
            notes: 'Auto-approved after payment completion',
            decidedBy: null, // System auto-approval
            decidedAt: new Date()
          }
        });

        this.logPaymentStep('CONTRACT_AUTO_APPROVED', {
          contractId: payment.contractId._id,
          policyNumber: policyNumber,
          newStatus: 'approved'
        });
        await this.handleSuccessfulPayment(payment);
      } else if (paymentStatus === 'failed') {

        await this.handleFailedPayment(payment);
      }

      const duration = Date.now() - startTime;
      this.logPaymentStep('VERIFY_COMPLETE', {
        duration: `${duration}ms`,
        success: paymentStatus === 'completed',
        status: paymentStatus
      });

      return {
        success: paymentStatus === 'completed',
        status: paymentStatus,
        payment: payment,
        chapaData: chapaTransaction
      };

    } catch (error) {
      this.logPaymentStep('VERIFY_ERROR', {
        error: error.message,
        stack: error.stack,
        response: error.response?.data
      });

      throw new Error(`Payment verification failed: ${error.message}`);
    }
  }

  /**
   * Handle successful payment notifications
   */
  async handleSuccessfulPayment(payment) {
    this.logPaymentStep('HANDLE_SUCCESS_START', {
      paymentId: payment._id,
      transactionId: payment.transactionId
    });

    try {
      const contract = payment.contractId;
      const customer = payment.customerId;
      await Notification.create({
        userId: customer._id,
        title: 'Payment Successful',
        message: `Your payment of ${payment.amount} ${payment.currency} for contract ${contract.contractNumber} has been processed successfully.`,
        type: 'payment_success',
        relatedId: payment._id,
        relatedModel: 'Payment'
      });

      this.logPaymentStep('CUSTOMER_NOTIFICATION_CREATED', {
        customerId: customer._id
      });
      const staffUsers = await User.find({ role: 'staff' });
      for (const staff of staffUsers) {
        await Notification.create({
          userId: staff._id,
          title: 'Payment Received',
          message: `Customer ${customer.fullName} completed payment for contract ${contract.contractNumber}. Amount: ${payment.amount} ${payment.currency}`,
          type: 'payment_notification',
          relatedId: payment._id,
          relatedModel: 'Payment'
        });
      }

      this.logPaymentStep('STAFF_NOTIFICATIONS_CREATED', {
        count: staffUsers.length
      });
      const adminUsers = await User.find({ role: 'admin' });
      for (const admin of adminUsers) {
        await Notification.create({
          userId: admin._id,
          title: 'Payment Completed',
          message: `Payment received for contract ${contract.contractNumber}. Customer: ${customer.fullName}, Amount: ${payment.amount} ${payment.currency}`,
          type: 'payment_notification',
          relatedId: payment._id,
          relatedModel: 'Payment'
        });
      }

      this.logPaymentStep('ADMIN_NOTIFICATIONS_CREATED', {
        count: adminUsers.length
      });
      if (customer.email) {
        await this.sendPaymentConfirmationEmail(payment);
      }
      if (customer.phone) {
        await this.sendPaymentConfirmationSMS(payment);
      }
      await this.sendAdminPaymentNotification(payment);

      this.logPaymentStep('HANDLE_SUCCESS_COMPLETE', {
        paymentId: payment._id
      });

    } catch (error) {
      this.logPaymentStep('HANDLE_SUCCESS_ERROR', {
        error: error.message,
        paymentId: payment._id
      });
      console.error('Error handling successful payment:', error);
    }
  }

  /**
   * Handle failed payment
   */
  async handleFailedPayment(payment) {
    this.logPaymentStep('HANDLE_FAILURE_START', {
      paymentId: payment._id,
      transactionId: payment.transactionId
    });

    try {
      const contract = payment.contractId;
      const customer = payment.customerId;
      await Notification.create({
        userId: customer._id,
        title: 'Payment Failed',
        message: `Your payment for contract ${contract.contractNumber} could not be processed. Please try again or contact support.`,
        type: 'payment_failed',
        relatedId: payment._id,
        relatedModel: 'Payment'
      });

      this.logPaymentStep('FAILURE_NOTIFICATION_CREATED', {
        customerId: customer._id
      });
      if (customer.email) {
        await this.sendPaymentFailureEmail(payment);
      }

      this.logPaymentStep('HANDLE_FAILURE_COMPLETE', {
        paymentId: payment._id
      });

    } catch (error) {
      this.logPaymentStep('HANDLE_FAILURE_ERROR', {
        error: error.message,
        paymentId: payment._id
      });
      console.error('Error handling failed payment:', error);
    }
  }

  /**
   * Send payment confirmation email
   */
  async sendPaymentConfirmationEmail(payment) {
    try {
      const contract = payment.contractId;
      const customer = payment.customerId;

      const emailSubject = `Payment Confirmation - Contract ${contract.contractNumber}`;
      const emailBody = `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
          <div style="text-align: center; margin-bottom: 30px;">
            <h1 style="color: #059669; margin-bottom: 10px;">✅ Payment Successful</h1>
            <p style="color: #6b7280; font-size: 16px;">Your insurance payment has been processed successfully</p>
          </div>
          
          <div style="background: #f0fdf4; border: 1px solid #bbf7d0; border-radius: 8px; padding: 20px; margin: 20px 0;">
            <h2 style="color: #059669; margin-top: 0;">Payment Details</h2>
            <table style="width: 100%; border-collapse: collapse;">
              <tr>
                <td style="padding: 8px 0; font-weight: bold;">Contract Number:</td>
                <td style="padding: 8px 0;">${contract.contractNumber}</td>
              </tr>
              <tr>
                <td style="padding: 8px 0; font-weight: bold;">Transaction ID:</td>
                <td style="padding: 8px 0;">${payment.transactionId}</td>
              </tr>
              <tr>
                <td style="padding: 8px 0; font-weight: bold;">Amount Paid:</td>
                <td style="padding: 8px 0; color: #059669; font-weight: bold;">${payment.amount.toLocaleString()} ${payment.currency}</td>
              </tr>
              <tr>
                <td style="padding: 8px 0; font-weight: bold;">Payment Date:</td>
                <td style="padding: 8px 0;">${payment.paidAt.toLocaleDateString()}</td>
              </tr>
              <tr>
                <td style="padding: 8px 0; font-weight: bold;">Payment Method:</td>
                <td style="padding: 8px 0;">Chapa Payment Gateway</td>
              </tr>
            </table>
          </div>

          <div style="background: #eff6ff; border: 1px solid #bfdbfe; border-radius: 8px; padding: 20px; margin: 20px 0;">
            <h3 style="color: #1d4ed8; margin-top: 0;">Vehicle Information</h3>
            <p><strong>Vehicle:</strong> ${contract.vehicleDetails?.make} ${contract.vehicleDetails?.model}</p>
            <p><strong>Plate Number:</strong> ${contract.vehicleDetails?.plateNumber}</p>
            <p><strong>Policy Type:</strong> ${contract.policyType}</p>
          </div>

          <div style="text-align: center; margin: 30px 0;">
            <p>Thank you for choosing VIMS Insurance!</p>
          </div>
        </div>
      `;

      await EmailService.sendEmail(customer.email, emailSubject, emailBody);
      this.logPaymentStep('CONFIRMATION_EMAIL_SENT', {
        to: customer.email,
        transactionId: payment.transactionId
      });

    } catch (error) {
      this.logPaymentStep('CONFIRMATION_EMAIL_ERROR', {
        error: error.message
      });
      console.error('Error sending payment confirmation email:', error);
    }
  }

  /**
   * Send payment confirmation SMS
   */
  async sendPaymentConfirmationSMS(payment) {
    try {
      const contract = payment.contractId;
      const customer = payment.customerId;

      const smsMessage = `VIMS Insurance: Payment successful! Contract ${contract.contractNumber}, Amount: ${payment.amount} ${payment.currency}, Transaction: ${payment.transactionId}. Your policy is now active.`;

      await SMSService.sendSMS(customer.phone, smsMessage);
      this.logPaymentStep('CONFIRMATION_SMS_SENT', {
        to: customer.phone,
        transactionId: payment.transactionId
      });

    } catch (error) {
      this.logPaymentStep('CONFIRMATION_SMS_ERROR', {
        error: error.message
      });
      console.error('Error sending payment confirmation SMS:', error);
    }
  }

  /**
   * Send payment failure email
   */
  async sendPaymentFailureEmail(payment) {
    try {
      const contract = payment.contractId;
      const customer = payment.customerId;

      const emailSubject = `Payment Failed - Contract ${contract.contractNumber}`;
      const emailBody = `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
          <div style="text-align: center; margin-bottom: 30px;">
            <h1 style="color: #dc2626; margin-bottom: 10px;">❌ Payment Failed</h1>
            <p style="color: #6b7280; font-size: 16px;">We were unable to process your payment</p>
          </div>
          
          <div style="background: #fef2f2; border: 1px solid #fecaca; border-radius: 8px; padding: 20px; margin: 20px 0;">
            <h2 style="color: #dc2626; margin-top: 0;">Payment Details</h2>
            <p><strong>Contract Number:</strong> ${contract.contractNumber}</p>
            <p><strong>Transaction ID:</strong> ${payment.transactionId}</p>
            <p><strong>Amount:</strong> ${payment.amount} ${payment.currency}</p>
            <p><strong>Failure Reason:</strong> ${payment.failureReason || 'Payment processing failed'}</p>
          </div>

          <div style="text-align: center; margin: 30px 0;">
            <a href="${this.frontendURL}/customer/payments" 
               style="background: #2563eb; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; display: inline-block;">
              Try Payment Again
            </a>
          </div>
        </div>
      `;

      await EmailService.sendEmail(customer.email, emailSubject, emailBody);
      this.logPaymentStep('FAILURE_EMAIL_SENT', {
        to: customer.email,
        transactionId: payment.transactionId
      });

    } catch (error) {
      this.logPaymentStep('FAILURE_EMAIL_ERROR', {
        error: error.message
      });
      console.error('Error sending payment failure email:', error);
    }
  }

  /**
   * Send admin notification for record keeping
   */
  async sendAdminPaymentNotification(payment) {
    try {
      const contract = payment.contractId;
      const customer = payment.customerId;

      const emailSubject = `Payment Received - Admin Notification`;
      const emailBody = `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
          <h2 style="color: #1f2937;">Payment Received - Admin Notification</h2>
          
          <div style="background: #f9fafb; border: 1px solid #e5e7eb; border-radius: 8px; padding: 20px; margin: 20px 0;">
            <h3 style="margin-top: 0;">Payment Details</h3>
            <table style="width: 100%; border-collapse: collapse;">
              <tr>
                <td style="padding: 8px 0; font-weight: bold;">Customer:</td>
                <td style="padding: 8px 0;">${customer.fullName} (${customer.email})</td>
              </tr>
              <tr>
                <td style="padding: 8px 0; font-weight: bold;">Contract Number:</td>
                <td style="padding: 8px 0;">${contract.contractNumber}</td>
              </tr>
              <tr>
                <td style="padding: 8px 0; font-weight: bold;">Transaction ID:</td>
                <td style="padding: 8px 0;">${payment.transactionId}</td>
              </tr>
              <tr>
                <td style="padding: 8px 0; font-weight: bold;">Amount:</td>
                <td style="padding: 8px 0; color: #059669; font-weight: bold;">${payment.amount.toLocaleString()} ${payment.currency}</td>
              </tr>
              <tr>
                <td style="padding: 8px 0; font-weight: bold;">Payment Date:</td>
                <td style="padding: 8px 0;">${payment.paidAt.toLocaleDateString()}</td>
              </tr>
            </table>
          </div>
        </div>
      `;

      const adminEmail = process.env.ADMIN_EMAIL || 'admin@abayvims.com';
      await EmailService.sendEmail(adminEmail, emailSubject, emailBody);
      this.logPaymentStep('ADMIN_EMAIL_SENT', {
        to: adminEmail,
        transactionId: payment.transactionId
      });

    } catch (error) {
      this.logPaymentStep('ADMIN_EMAIL_ERROR', {
        error: error.message
      });
      console.error('Error sending admin payment notification:', error);
    }
  }

  /**
   * Get payment status
   */
  async getPaymentStatus(txRef) {
    this.requireConfiguration(); // Check if service is configured
    
    this.logPaymentStep('GET_STATUS', { txRef });

    try {
      const payment = await Payment.findOne({
        $or: [
          { chapaReference: txRef },
          { transactionId: txRef },
          { chapaTransactionId: txRef }
        ]
      }).populate('contractId').populate('customerId');

      if (!payment) {
        this.logPaymentStep('STATUS_NOT_FOUND', { txRef });
        return { found: false };
      }

      this.logPaymentStep('STATUS_FOUND', {
        paymentId: payment._id,
        status: payment.status,
        amount: payment.amount
      });

      return {
        found: true,
        payment: payment,
        status: payment.status,
        amount: payment.amount,
        currency: payment.currency,
        paidAt: payment.paidAt
      };

    } catch (error) {
      this.logPaymentStep('STATUS_ERROR', {
        error: error.message,
        txRef
      });
      throw error;
    }
  }

  /**
   * Webhook handler for Chapa callbacks
   */
  async handleWebhook(webhookData) {
    this.requireConfiguration(); // Check if service is configured
    
    this.logPaymentStep('WEBHOOK_RECEIVED', { webhookData });

    try {
      const { tx_ref, status, reference } = webhookData;

      if (!tx_ref) {
        throw new Error('Transaction reference not provided in webhook');
      }
      const verificationResult = await this.verifyPayment(tx_ref);

      this.logPaymentStep('WEBHOOK_PROCESSED', {
        txRef: tx_ref,
        status: status,
        verificationResult: verificationResult.success
      });

      return verificationResult;

    } catch (error) {
      this.logPaymentStep('WEBHOOK_ERROR', {
        error: error.message,
        webhookData
      });
      throw error;
    }
  }
}

export default EnhancedChapaPaymentService;
