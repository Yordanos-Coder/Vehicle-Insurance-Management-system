import axios from 'axios';
import mongoose from 'mongoose';
import CompensationPayment from '../models/CompensationPayment.js';
import AccidentReport from '../models/AccidentReport.js';
import Contract from '../models/Contract.js';
import Claim from '../models/claim.js';
import User from '../models/user.js';
import EmailService from './EmailService.js';
import NotificationService from './NotificationService.js';
import AccidentPayoutService from './AccidentPayoutService.js';

class CompensationPaymentService {
  constructor() {
    // Don't initialize in constructor - read from env when needed
  }

  // Getter methods to ensure we always get fresh env values
  get chapaSecretKey() {
    return process.env.CHAPA_SECRET_KEY;
  }

  get chapaBaseUrl() {
    return process.env.CHAPA_BASE_URL || 'https://api.chapa.co/v1';
  }

  get callbackUrl() {
    return process.env.CHAPA_CALLBACK_URL || `${process.env.BACKEND_URL}/api/compensation-payments/chapa/callback`;
  }

  /**
   * Initialize a compensation payment with contract validation
   */
  async initiatePayment(paymentData, adminId) {
    try {
      const { accidentReportId, claimId, compensationAmount, currency, description, recipientBankDetails, deductions } = paymentData;

      let claim = null;
      let customerId, policyId, contractId;
      let accident = null;

      // If claimId is provided, validate it
      if (claimId) {
        claim = await Claim.findById(claimId)
          .populate('customerId', 'fullName email phone')
          .populate('policyId', 'policyNumber title');

        if (!claim) {
          throw new Error('Claim not found');
        }

        if (claim.status !== 'approved') {
          throw new Error('Claim must be approved before initiating payment');
        }

        customerId = claim.customerId._id;
        policyId = claim.policyId._id;
      } 
      // If no claim but accident report is provided
      else if (accidentReportId) {
        accident = await AccidentReport.findById(accidentReportId)
          .populate('customerId', 'fullName email phone')
          .populate('contractId')
          .populate('policyId');

        if (!accident) {
          throw new Error('Accident report not found');
        }

        // Validate accident status
        if (accident.status !== 'approved') {
          throw new Error(`ACCIDENT_NOT_APPROVED: Accident must be approved before payment. Current status: ${accident.status.toUpperCase()}`);
        }

        // Check for duplicate payout
        const duplicateCheck = await AccidentPayoutService.checkDuplicatePayout(accidentReportId);
        
        if (duplicateCheck.isDuplicate) {
          // Check if there's an existing compensation payment
          const existingPayment = await CompensationPayment.findOne({
            accidentReportId,
            status: { $in: ['pending', 'processing'] }
          }).sort({ createdAt: -1 });

          if (existingPayment) {
            // Return the existing payment ID instead of throwing error
            console.log('⚠️ Found existing payment in progress:', existingPayment._id);
            const error = new Error(duplicateCheck.message || 'DUPLICATE_PAYOUT: This accident has already been paid.');
            error.existingPaymentId = existingPayment._id;
            error.existingPayment = existingPayment;
            throw error;
          }
          
          throw new Error(duplicateCheck.message || 'DUPLICATE_PAYOUT: This accident has already been paid.');
        }

        customerId = accident.customerId?._id;
        policyId = accident.policyId?._id;
        contractId = accident.contractId?._id || accident.policyId?._id;

        if (!customerId) {
          throw new Error('Customer information not found in accident report');
        }

        console.log('✅ All validations passed. Proceeding with payment initiation...');
      } else {
        throw new Error('Either claimId or accidentReportId must be provided');
      }

      // Create compensation payment record
      const compensationPayment = new CompensationPayment({
        claimId: claim?._id,
        accidentReportId: accidentReportId || claim?.accidentReportId,
        customerId,
        policyId: policyId || contractId,
        compensationAmount,
        currency: currency || 'ETB',
        description: description || `Compensation payment ${claim ? `for claim ${claim.claimNumber}` : `for accident ${accident?.reportNumber || ''}`}`,
        recipientBankDetails,
        deductions: deductions || {},
        initiatedBy: adminId,
        status: 'approved', // Auto-approve for direct payments
        approvedBy: adminId,
        approvedAt: new Date(),
        paymentMethod: 'chapa'
      });

      // Add workflow entries
      compensationPayment.workflowHistory.push({
        action: 'initiated',
        performedBy: adminId,
        comments: 'Payment initiated by admin',
        performedAt: new Date()
      });

      compensationPayment.workflowHistory.push({
        action: 'approved',
        performedBy: adminId,
        comments: 'Auto-approved for direct payment',
        performedAt: new Date()
      });

      await compensationPayment.save();

      // If this is for an accident, initiate payout tracking
      if (accidentReportId) {
        const adminUser = await User.findById(adminId);
        await AccidentPayoutService.initiateAccidentPayout(
          accidentReportId,
          {
            amount: compensationPayment.netPayableAmount || compensationAmount,
            currency: currency || 'ETB',
            paymentMethod: 'chapa',
            notes: `Compensation payment initiated via Chapa. Reference: ${compensationPayment.transactionReference}`
          },
          adminUser
        );
      }

      // Send notification to customer
      await this.sendPaymentInitiatedNotification(compensationPayment, await User.findById(customerId));

      return {
        success: true,
        data: compensationPayment,
        message: 'Compensation payment initiated successfully'
      };
    } catch (error) {
      console.error('❌ Error initiating compensation payment:', error);
      
      // Return user-friendly error messages
      if (error.message.includes('DUPLICATE_PAYOUT')) {
        throw new Error('Cannot process payment: This accident has already been paid. Duplicate payouts are not allowed.');
      }
      if (error.message.includes('ACCIDENT_NOT_APPROVED')) {
        throw new Error('Cannot process payment: Accident must be approved before compensation can be processed.');
      }
      
      throw error;
    }
  }

  /**
   * Approve a compensation payment
   */
  async approvePayment(paymentId, adminId, comments = '') {
    try {
      const payment = await CompensationPayment.findById(paymentId)
        .populate('customerId', 'fullName email phone')
        .populate('claimId', 'claimNumber');

      if (!payment) {
        throw new Error('Payment not found');
      }

      if (payment.status !== 'pending') {
        throw new Error('Only pending payments can be approved');
      }

      await payment.approve(adminId, comments);

      // Send notification
      await this.sendPaymentApprovedNotification(payment);

      return {
        success: true,
        data: payment,
        message: 'Payment approved successfully'
      };
    } catch (error) {
      console.error('Error approving payment:', error);
      throw error;
    }
  }

  /**
   * Process payment through Chapa
   */
  async processPaymentThroughChapa(paymentId, adminId) {
    try {
      console.log('🔄 [Chapa] Processing payment through Chapa for payment ID:', paymentId);
      
      // Validate Chapa configuration
      if (!this.chapaSecretKey) {
        console.error('❌ [Chapa] CHAPA_SECRET_KEY not configured');
        throw new Error('Chapa payment gateway is not configured. Please contact administrator.');
      }

      if (!this.chapaSecretKey.startsWith('CHASECK_TEST-') && !this.chapaSecretKey.startsWith('CHASECK-')) {
        console.error('❌ [Chapa] Invalid CHAPA_SECRET_KEY format');
        throw new Error('Invalid Chapa configuration. Please contact administrator.');
      }

      const payment = await CompensationPayment.findById(paymentId)
        .populate('customerId', 'fullName email phone')
        .populate('claimId', 'claimNumber');

      if (!payment) {
        throw new Error('Payment not found');
      }

      console.log('📋 [Chapa] Payment status:', payment.status);
      console.log('💰 [Chapa] Payment amount:', payment.netPayableAmount, payment.currency);
      console.log('👤 [Chapa] Customer email:', payment.customerId.email);

      if (payment.status !== 'approved') {
        throw new Error(`Payment must be approved before processing. Current status: ${payment.status}`);
      }

      // Validate customer email
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!payment.customerId.email || !emailRegex.test(payment.customerId.email)) {
        throw new Error('Invalid customer email address. Please update customer information.');
      }

      // Mark as processing
      await payment.markAsProcessing(adminId);

      // Generate unique transaction reference
      const txRef = `COMP-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;

      console.log('🔑 [Chapa] Generated transaction reference:', txRef);

      // Prepare customer name
      const fullName = payment.customerId.fullName || 'Customer';
      const nameParts = fullName.split(' ');
      const firstName = nameParts[0] || 'Customer';
      const lastName = nameParts.slice(1).join(' ') || firstName;

      // Prepare Chapa payment request
      // Note: Chapa has strict limits - title max 16 chars, description max 50 chars
      const chapaPayload = {
        amount: payment.netPayableAmount,
        currency: payment.currency,
        email: payment.customerId.email,
        first_name: firstName,
        last_name: lastName,
        phone_number: payment.customerId.phone || '0911000000',
        tx_ref: txRef,
        callback_url: this.callbackUrl,
        return_url: `${process.env.FRONTEND_URL}/admin/compensation-payments?payment_id=${payment._id}&status=success`,
        customization: {
          title: 'Compensation', // Max 16 chars
          description: `Payment ${payment.paymentNumber.substring(0, 30)}` // Max 50 chars
        },
        meta: {
          payment_id: payment._id.toString(),
          claim_id: payment.claimId?._id?.toString() || '',
          accident_id: payment.accidentReportId?.toString() || '',
          payment_type: 'compensation'
        }
      };

      console.log('📤 [Chapa] Sending payload to Chapa:');
      console.log('   Amount:', chapaPayload.amount, chapaPayload.currency);
      console.log('   Email:', chapaPayload.email);
      console.log('   Name:', chapaPayload.first_name, chapaPayload.last_name);
      console.log('   TX Ref:', chapaPayload.tx_ref);
      console.log('🌐 [Chapa] API URL:', `${this.chapaBaseUrl}/transaction/initialize`);
      console.log('🔐 [Chapa] Secret Key (first 20 chars):', this.chapaSecretKey.substring(0, 20) + '...');

      // Initialize Chapa payment
      const chapaResponse = await axios.post(
        `${this.chapaBaseUrl}/transaction/initialize`,
        chapaPayload,
        {
          headers: {
            'Authorization': `Bearer ${this.chapaSecretKey}`,
            'Content-Type': 'application/json'
          },
          timeout: 30000 // 30 second timeout
        }
      );

      console.log('📥 [Chapa] Response status:', chapaResponse.status);
      console.log('📥 [Chapa] Response data:', JSON.stringify(chapaResponse.data, null, 2));

      if (chapaResponse.data.status === 'success' && chapaResponse.data.data) {
        const checkoutUrl = chapaResponse.data.data.checkout_url;
        
        if (!checkoutUrl) {
          console.error('❌ [Chapa] No checkout URL in response');
          await payment.markAsFailed('No checkout URL received from Chapa');
          throw new Error('No checkout URL received from Chapa');
        }

        // Update payment with Chapa details
        payment.chapaDetails = {
          txRef: txRef,
          checkoutUrl: checkoutUrl,
          status: 'pending',
          rawResponse: chapaResponse.data
        };

        await payment.save();

        console.log('✅ [Chapa] Payment updated with Chapa details');
        console.log('🔗 [Chapa] Checkout URL:', checkoutUrl);

        // Send payment link to customer
        try {
          await this.sendPaymentLinkNotification(payment, checkoutUrl);
        } catch (emailError) {
          console.error('⚠️ [Chapa] Failed to send email notification:', emailError.message);
          // Don't fail the payment if email fails
        }

        return {
          success: true,
          data: {
            payment,
            checkoutUrl: checkoutUrl,
            checkout_url: checkoutUrl // Include both formats for compatibility
          },
          message: 'Payment processing initiated through Chapa successfully'
        };
      } else {
        console.error('❌ [Chapa] Initialization failed:', chapaResponse.data);
        await payment.markAsFailed('Chapa initialization failed: ' + (chapaResponse.data.message || 'Unknown error'));
        throw new Error('Failed to initialize Chapa payment: ' + (chapaResponse.data.message || 'Unknown error'));
      }
    } catch (error) {
      console.error('❌ [Chapa] Error processing payment:', error.message);
      
      // Log detailed error information
      if (error.response) {
        console.error('❌ [Chapa] Response status:', error.response.status);
        console.error('❌ [Chapa] Response data:', JSON.stringify(error.response.data, null, 2));
        console.error('❌ [Chapa] Response headers:', JSON.stringify(error.response.headers, null, 2));
      } else if (error.request) {
        console.error('❌ [Chapa] No response received from Chapa API');
        console.error('❌ [Chapa] Request details:', error.request);
      } else {
        console.error('❌ [Chapa] Error details:', error.message);
      }
      
      // Mark payment as failed
      if (paymentId) {
        try {
          const payment = await CompensationPayment.findById(paymentId);
          if (payment) {
            const errorMessage = error.response?.data?.message || error.message || 'Payment processing failed';
            await payment.markAsFailed(errorMessage);
          }
        } catch (updateError) {
          console.error('❌ [Chapa] Failed to update payment status:', updateError);
        }
      }
      
      // Return user-friendly error message
      if (error.response?.status === 401) {
        throw new Error('Chapa authentication failed. Please contact administrator to verify payment gateway configuration.');
      } else if (error.response?.status === 400) {
        const chapaError = error.response.data?.message;
        let errorMsg = 'Payment validation failed';
        
        if (typeof chapaError === 'object') {
          // Convert object errors to readable string
          const errors = Object.entries(chapaError).map(([key, value]) => {
            const messages = Array.isArray(value) ? value.join(', ') : value;
            return `${key}: ${messages}`;
          }).join('; ');
          errorMsg = `Payment validation failed: ${errors}`;
        } else if (typeof chapaError === 'string') {
          errorMsg = `Payment validation failed: ${chapaError}`;
        }
        
        throw new Error(errorMsg);
      } else if (error.code === 'ECONNREFUSED' || error.code === 'ETIMEDOUT') {
        throw new Error('Unable to connect to payment gateway. Please try again later.');
      }
      
      throw error;
    }
  }

  /**
   * Handle Chapa callback/webhook with accident payout completion
   */
  async handleChapaCallback(callbackData) {
    try {
      const { tx_ref, status, transaction_id, meta } = callbackData;

      // Find payment by transaction reference
      const payment = await CompensationPayment.findOne({ 'chapaDetails.txRef': tx_ref })
        .populate('customerId', 'fullName email phone')
        .populate('claimId', 'claimNumber');

      if (!payment) {
        throw new Error('Payment not found for transaction reference');
      }

      // Update payment status based on Chapa response
      if (status === 'success') {
        payment.chapaDetails.transactionId = transaction_id;
        payment.chapaDetails.status = 'success';
        payment.chapaDetails.responseCode = callbackData.charge_response_code;
        payment.chapaDetails.responseMessage = callbackData.charge_response_message;
        payment.chapaDetails.rawResponse = callbackData;

        await payment.markAsCompleted(payment.chapaDetails);

        // Update claim status to settled
        const claim = await Claim.findById(payment.claimId);
        if (claim) {
          await claim.settle(payment.netPayableAmount);
        }

        // ✅ Update accident report payment status and complete payout
        if (payment.accidentReportId) {
          console.log('✅ Completing accident payout for:', payment.accidentReportId);
          
          // Complete the accident payout using AccidentPayoutService
          const payoutCompletion = await AccidentPayoutService.completeAccidentPayout(
            payment.accidentReportId,
            {
              reference: payment.transactionReference,
              transactionReference: payment.transactionReference,
              chapaTransactionId: transaction_id,
              tx_ref: tx_ref,
              amount: payment.netPayableAmount,
              currency: payment.currency
            }
          );

          if (payoutCompletion.success) {
            console.log('✅ Accident payout completed successfully');
          } else {
            console.error('❌ Failed to complete accident payout:', payoutCompletion.message);
          }

          // Also update accident report directly for redundancy
          await AccidentReport.findByIdAndUpdate(payment.accidentReportId, {
            paymentStatus: 'completed',
            isPaid: true,
            compensationPaymentId: payment._id,
            'financial.payoutAmount': payment.netPayableAmount,
            'financial.payoutDate': new Date(),
            'payout.status': 'paid',
            'payout.paymentReference': payment.transactionReference,
            'payout.chapaTransactionId': transaction_id,
            'payout.paidAt': new Date()
          });
        }

        // Send success notification
        await this.sendPaymentCompletedNotification(payment);

        return {
          success: true,
          data: payment,
          message: 'Payment completed successfully and accident payout recorded'
        };
      } else {
        payment.chapaDetails.status = 'failed';
        payment.chapaDetails.responseMessage = callbackData.charge_response_message || 'Payment failed';
        payment.chapaDetails.rawResponse = callbackData;

        await payment.markAsFailed(payment.chapaDetails.responseMessage);

        // Update accident report payment status to failed
        if (payment.accidentReportId) {
          await AccidentReport.findByIdAndUpdate(payment.accidentReportId, {
            paymentStatus: 'failed',
            'payout.status': 'failed'
          });
        }

        // Send failure notification
        await this.sendPaymentFailedNotification(payment);

        return {
          success: false,
          data: payment,
          message: 'Payment failed'
        };
      }
    } catch (error) {
      console.error('❌ Error handling Chapa callback:', error);
      throw error;
    }
  }

  /**
   * Verify payment status with Chapa
   */
  async verifyPayment(paymentId) {
    try {
      const payment = await CompensationPayment.findById(paymentId);

      if (!payment || !payment.chapaDetails.txRef) {
        throw new Error('Payment or transaction reference not found');
      }

      const verifyResponse = await axios.get(
        `${this.chapaBaseUrl}/transaction/verify/${payment.chapaDetails.txRef}`,
        {
          headers: {
            'Authorization': `Bearer ${this.chapaSecretKey}`
          }
        }
      );

      if (verifyResponse.data.status === 'success') {
        const txData = verifyResponse.data.data;

        // Update payment based on verification
        if (txData.status === 'success' && payment.status !== 'completed') {
          await this.handleChapaCallback({
            tx_ref: payment.chapaDetails.txRef,
            status: 'success',
            transaction_id: txData.transaction_id,
            charge_response_code: txData.charge_response_code,
            charge_response_message: txData.charge_response_message,
            ...txData
          });
        }

        return {
          success: true,
          data: txData,
          message: 'Payment verification successful'
        };
      } else {
        throw new Error('Payment verification failed');
      }
    } catch (error) {
      console.error('Error verifying payment:', error);
      throw error;
    }
  }

  /**
   * Get payment details
   */
  async getPaymentDetails(paymentId) {
    try {
      const payment = await CompensationPayment.findById(paymentId)
        .populate('customerId', 'fullName email phone')
        .populate('claimId', 'claimNumber type status estimatedAmount approvedAmount')
        .populate('policyId', 'policyNumber title')
        .populate('initiatedBy', 'fullName email')
        .populate('approvedBy', 'fullName email')
        .populate('processedBy', 'fullName email');

      if (!payment) {
        throw new Error('Payment not found');
      }

      return {
        success: true,
        data: payment
      };
    } catch (error) {
      console.error('Error getting payment details:', error);
      throw error;
    }
  }

  /**
   * Get all payments with filters
   */
  async getAllPayments(filters = {}) {
    try {
      const { status, customerId, claimId, startDate, endDate, page = 1, limit = 20 } = filters;

      const query = {};

      if (status) query.status = status;
      if (customerId) query.customerId = customerId;
      if (claimId) query.claimId = claimId;
      if (startDate || endDate) {
        query.createdAt = {};
        if (startDate) query.createdAt.$gte = new Date(startDate);
        if (endDate) query.createdAt.$lte = new Date(endDate);
      }

      const skip = (page - 1) * limit;

      const [payments, total] = await Promise.all([
        CompensationPayment.find(query)
          .populate('customerId', 'fullName email phone')
          .populate('claimId', 'claimNumber type status')
          .populate('policyId', 'policyNumber title')
          .populate('initiatedBy', 'fullName email')
          .populate('approvedBy', 'fullName email')
          .sort({ createdAt: -1 })
          .skip(skip)
          .limit(limit),
        CompensationPayment.countDocuments(query)
      ]);

      return {
        success: true,
        data: {
          payments,
          pagination: {
            total,
            page,
            limit,
            pages: Math.ceil(total / limit)
          }
        }
      };
    } catch (error) {
      console.error('Error getting all payments:', error);
      throw error;
    }
  }

  /**
   * Get payment statistics
   */
  async getPaymentStatistics(dateRange = {}) {
    try {
      const stats = await CompensationPayment.getPaymentStats(dateRange);

      return {
        success: true,
        data: stats
      };
    } catch (error) {
      console.error('Error getting payment statistics:', error);
      throw error;
    }
  }

  // Notification methods
  async sendPaymentInitiatedNotification(payment, customer) {
    try {
      await EmailService.sendEmail(
        customer.email,
        'Compensation Payment Initiated',
        `
          <h2>Compensation Payment Initiated</h2>
          <p>Dear ${customer.fullName},</p>
          <p>A compensation payment has been initiated for your claim.</p>
          <p><strong>Payment Number:</strong> ${payment.paymentNumber}</p>
          <p><strong>Amount:</strong> ${payment.formattedCompensationAmount}</p>
          <p><strong>Net Payable:</strong> ${payment.formattedNetAmount}</p>
          <p>The payment is currently pending approval.</p>
        `
      );

      payment.addNotification({
        type: 'email',
        recipient: customer.email,
        subject: 'Compensation Payment Initiated',
        status: 'sent'
      });
    } catch (error) {
      console.error('Error sending payment initiated notification:', error);
    }
  }

  async sendPaymentApprovedNotification(payment) {
    try {
      await EmailService.sendEmail(
        payment.customerId.email,
        'Compensation Payment Approved',
        `
          <h2>Compensation Payment Approved</h2>
          <p>Dear ${payment.customerId.fullName},</p>
          <p>Your compensation payment has been approved and will be processed shortly.</p>
          <p><strong>Payment Number:</strong> ${payment.paymentNumber}</p>
          <p><strong>Net Payable Amount:</strong> ${payment.formattedNetAmount}</p>
        `
      );
    } catch (error) {
      console.error('Error sending payment approved notification:', error);
    }
  }

  async sendPaymentLinkNotification(payment, checkoutUrl) {
    try {
      await EmailService.sendEmail(
        payment.customerId.email,
        'Complete Your Compensation Payment',
        `
          <h2>Complete Your Compensation Payment</h2>
          <p>Dear ${payment.customerId.fullName},</p>
          <p>Your compensation payment is ready to be processed.</p>
          <p><strong>Payment Number:</strong> ${payment.paymentNumber}</p>
          <p><strong>Amount:</strong> ${payment.formattedNetAmount}</p>
          <p>Please click the link below to complete the payment process:</p>
          <p><a href="${checkoutUrl}" style="background-color: #4CAF50; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px;">Complete Payment</a></p>
        `
      );
    } catch (error) {
      console.error('Error sending payment link notification:', error);
    }
  }

  async sendPaymentCompletedNotification(payment) {
    try {
      // Send email notification
      await EmailService.sendEmail(
        payment.customerId.email,
        'Compensation Payment Completed - VIMS',
        `
          <!DOCTYPE html>
          <html>
          <head>
            <style>
              body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
              .container { max-width: 600px; margin: 0 auto; padding: 20px; }
              .header { background: linear-gradient(135deg, #10b981 0%, #059669 100%); color: white; padding: 30px; text-align: center; border-radius: 10px 10px 0 0; }
              .content { background: #f9fafb; padding: 30px; border-radius: 0 0 10px 10px; }
              .info-box { background: white; padding: 20px; margin: 20px 0; border-radius: 8px; border-left: 4px solid #10b981; }
              .info-row { display: flex; justify-content: space-between; padding: 10px 0; border-bottom: 1px solid #e5e7eb; }
              .info-label { font-weight: bold; color: #6b7280; }
              .info-value { color: #111827; }
              .amount { font-size: 24px; font-weight: bold; color: #10b981; text-align: center; margin: 20px 0; }
              .footer { text-align: center; color: #6b7280; font-size: 12px; margin-top: 30px; }
              .success-icon { font-size: 48px; text-align: center; margin: 20px 0; }
            </style>
          </head>
          <body>
            <div class="container">
              <div class="header">
                <h1>✅ Payment Completed Successfully!</h1>
              </div>
              <div class="content">
                <div class="success-icon">🎉</div>
                <p>Dear <strong>${payment.customerId.fullName}</strong>,</p>
                <p>Great news! Your compensation payment has been processed and completed successfully.</p>
                
                <div class="amount">
                  ${payment.formattedNetAmount}
                </div>
                
                <div class="info-box">
                  <h3 style="margin-top: 0; color: #10b981;">Payment Details</h3>
                  <div class="info-row">
                    <span class="info-label">Payment Number:</span>
                    <span class="info-value">${payment.paymentNumber}</span>
                  </div>
                  <div class="info-row">
                    <span class="info-label">Receipt Number:</span>
                    <span class="info-value">${payment.receiptNumber}</span>
                  </div>
                  <div class="info-row">
                    <span class="info-label">Transaction ID:</span>
                    <span class="info-value">${payment.chapaDetails.transactionId}</span>
                  </div>
                  <div class="info-row">
                    <span class="info-label">Payment Date:</span>
                    <span class="info-value">${new Date().toLocaleDateString()}</span>
                  </div>
                  <div class="info-row" style="border-bottom: none;">
                    <span class="info-label">Status:</span>
                    <span class="info-value" style="color: #10b981; font-weight: bold;">✓ COMPLETED</span>
                  </div>
                </div>
                
                <p>The compensation amount has been processed through Chapa payment gateway and will be reflected in your account shortly.</p>
                
                <p>You can view your payment details anytime by logging into your account.</p>
                
                <p style="margin-top: 30px;">Thank you for your patience throughout this process.</p>
                
                <p>Best regards,<br><strong>VIMS Team</strong></p>
              </div>
              <div class="footer">
                <p>This is an automated notification from Vehicle Insurance Management System (VIMS)</p>
                <p>If you have any questions, please contact our support team.</p>
              </div>
            </div>
          </body>
          </html>
        `
      );

      // Create in-app notification
      const NotificationService = (await import('./NotificationService.js')).default;
      await NotificationService.createNotification({
        recipient: payment.customerId._id,
        recipientRole: 'customer',
        type: 'payment_completed',
        category: 'payment',
        title: '💰 Compensation Payment Completed',
        message: `Your compensation payment of ${payment.formattedNetAmount} has been completed successfully. Payment Number: ${payment.paymentNumber}`,
        priority: 'high',
        relatedEntities: {
          paymentId: payment._id
        },
        actions: [
          {
            label: 'View Payment Details',
            action: 'view',
            url: `/customer/payments/${payment._id}`,
            style: 'primary'
          }
        ],
        channels: {
          inApp: { enabled: true }
        },
        metadata: {
          paymentNumber: payment.paymentNumber,
          amount: payment.netPayableAmount,
          currency: payment.currency,
          transactionId: payment.chapaDetails.transactionId,
          receiptNumber: payment.receiptNumber
        }
      });

      console.log('✅ Payment completion notifications sent successfully');
    } catch (error) {
      console.error('❌ Error sending payment completed notification:', error);
    }
  }

  async sendPaymentFailedNotification(payment) {
    try {
      await EmailService.sendEmail(
        payment.customerId.email,
        'Compensation Payment Failed',
        `
          <h2>Compensation Payment Failed</h2>
          <p>Dear ${payment.customerId.fullName},</p>
          <p>Unfortunately, your compensation payment could not be completed.</p>
          <p><strong>Payment Number:</strong> ${payment.paymentNumber}</p>
          <p><strong>Reason:</strong> ${payment.chapaDetails.responseMessage}</p>
          <p>Please contact our support team for assistance.</p>
        `
      );
    } catch (error) {
      console.error('Error sending payment failed notification:', error);
    }
  }
}

export default new CompensationPaymentService();
