import Contract from '../models/Contract.js';
import PaymentTransaction from '../models/PaymentTransaction.js';
import User from '../models/user.js';
import Notification from '../models/Notification.js';
import EnhancedChapaPaymentService from '../services/EnhancedChapaPaymentService.js';
import EmailService from '../services/EmailService.js';
import SMSService from '../services/SMSService.js';

let chapaService;
try {
  chapaService = new EnhancedChapaPaymentService();
} catch (error) {
  console.warn('⚠️ Chapa payment service initialization failed in paymentWorkflowController:', error.message);
  chapaService = null;
}

class PaymentWorkflowController {

  async setPaymentAmount(req, res) {
    try {
      const { contractId } = req.params;
      const { amount, currency = 'ETB', paymentDeadline, notes } = req.body;
      const staffId = req.user.id;
      if (!amount || amount <= 0) {
        return res.status(400).json({
          success: false,
          message: 'Valid payment amount is required'
        });
      }
      const contract = await Contract.findById(contractId).populate('customerId');
      if (!contract) {
        return res.status(404).json({
          success: false,
          message: 'Contract not found'
        });
      }
      if (contract.status !== 'Pending Payment' && contract.status !== 'pending_payment') {
        return res.status(400).json({
          success: false,
          message: 'Contract is not in pending payment status'
        });
      }
      const deadline = paymentDeadline ? new Date(paymentDeadline) : new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
      const paymentTransaction = new PaymentTransaction({
        contractId,
        customerId: contract.customerId._id,
        staffId,
        amount: parseFloat(amount),
        currency,
        paymentDeadline: deadline,
        customerInfo: {
          name: contract.customerId.fullName,
          email: contract.customerId.email,
          phone: contract.customerId.phone
        },
        status: 'pending'
      });

      await paymentTransaction.save();
      await Contract.findByIdAndUpdate(contractId, {
        status: 'Pending Payment',
        paymentAmount: amount,
        paymentCurrency: currency,
        paymentDeadline: deadline,
        paymentTransactionId: paymentTransaction._id,
        'workflow.paymentAmountSetAt': new Date(),
        'workflow.paymentAmountSetBy': staffId
      });
      await this.sendPaymentReminder(paymentTransaction._id);
      await Notification.create({
        userId: staffId,
        title: 'Payment Amount Set',
        message: `Payment amount of ${amount} ${currency} set for contract ${contract.contractNumber}`,
        type: 'payment_workflow',
        relatedId: contractId,
        relatedModel: 'Contract'
      });

      res.json({
        success: true,
        message: 'Payment amount set and reminder sent to customer',
        data: {
          paymentTransaction: paymentTransaction._id,
          amount,
          currency,
          deadline,
          contractNumber: contract.contractNumber
        }
      });

    } catch (error) {
      console.error('Set payment amount error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to set payment amount',
        error: error.message
      });
    }
  }
  async sendPaymentReminder(paymentTransactionId) {
    try {
      const paymentTransaction = await PaymentTransaction.findById(paymentTransactionId)
        .populate('contractId')
        .populate('customerId');

      if (!paymentTransaction) {
        throw new Error('Payment transaction not found');
      }

      const contract = paymentTransaction.contractId;
      const customer = paymentTransaction.customerId;
      await Notification.create({
        userId: customer._id,
        title: 'Payment Required',
        message: `Payment of ${paymentTransaction.amount} ${paymentTransaction.currency} is required for contract ${contract.contractNumber}. Deadline: ${paymentTransaction.paymentDeadline.toLocaleDateString()}`,
        type: 'payment_reminder',
        relatedId: paymentTransaction._id,
        relatedModel: 'PaymentTransaction'
      });
      await this.sendPaymentReminderEmail(paymentTransaction);
      if (customer.phone) {
        await this.sendPaymentReminderSMS(paymentTransaction);
      }
      paymentTransaction.reminderSent = true;
      paymentTransaction.reminderSentAt = new Date();
      await paymentTransaction.save();

      console.log(`Payment reminder sent for transaction: ${paymentTransaction.transactionReference}`);

    } catch (error) {
      console.error('Send payment reminder error:', error);
      throw error;
    }
  }
  async sendPaymentReminderEmail(paymentTransaction) {
    try {
      const contract = paymentTransaction.contractId;
      const customer = paymentTransaction.customerId;

      const emailSubject = `Payment Required - Contract ${contract.contractNumber}`;
      const paymentUrl = `${process.env.FRONTEND_URL}/customer/payments/${paymentTransaction._id}`;

      const emailBody = `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
          <div style="text-align: center; margin-bottom: 30px;">
            <h1 style="color: #2563eb; margin-bottom: 10px;">💳 Payment Required</h1>
            <p style="color: #6b7280; font-size: 16px;">Your insurance contract payment is ready</p>
          </div>
          
          <div style="background: #eff6ff; border: 1px solid #bfdbfe; border-radius: 8px; padding: 20px; margin: 20px 0;">
            <h2 style="color: #1d4ed8; margin-top: 0;">Payment Details</h2>
            <table style="width: 100%; border-collapse: collapse;">
              <tr>
                <td style="padding: 8px 0; font-weight: bold;">Contract Number:</td>
                <td style="padding: 8px 0;">${contract.contractNumber}</td>
              </tr>
              <tr>
                <td style="padding: 8px 0; font-weight: bold;">Amount Due:</td>
                <td style="padding: 8px 0; color: #dc2626; font-weight: bold; font-size: 18px;">${paymentTransaction.amount.toLocaleString()} ${paymentTransaction.currency}</td>
              </tr>
              <tr>
                <td style="padding: 8px 0; font-weight: bold;">Payment Deadline:</td>
                <td style="padding: 8px 0; color: #d97706; font-weight: bold;">${paymentTransaction.paymentDeadline.toLocaleDateString()}</td>
              </tr>
              <tr>
                <td style="padding: 8px 0; font-weight: bold;">Reference Number:</td>
                <td style="padding: 8px 0;">${paymentTransaction.transactionReference}</td>
              </tr>
            </table>
          </div>

          <div style="background: #f0fdf4; border: 1px solid #bbf7d0; border-radius: 8px; padding: 20px; margin: 20px 0;">
            <h3 style="color: #059669; margin-top: 0;">Vehicle Information</h3>
            <p><strong>Vehicle:</strong> ${contract.vehicleDetails?.make} ${contract.vehicleDetails?.model}</p>
            <p><strong>Plate Number:</strong> ${contract.vehicleDetails?.plateNumber}</p>
            <p><strong>Policy Type:</strong> ${contract.policyType}</p>
          </div>

          <div style="text-align: center; margin: 30px 0;">
            <a href="${paymentUrl}" 
               style="background: #2563eb; color: white; padding: 15px 30px; text-decoration: none; border-radius: 8px; display: inline-block; font-weight: bold; font-size: 16px;">
              Pay Now
            </a>
          </div>

          <div style="background: #fef3c7; border: 1px solid #fcd34d; border-radius: 8px; padding: 15px; margin: 20px 0;">
            <p style="margin: 0;"><strong>Important:</strong></p>
            <ul style="margin: 10px 0;">
              <li>Payment must be completed before the deadline</li>
              <li>Your policy will be activated after successful payment</li>
              <li>Keep your reference number for tracking</li>
            </ul>
          </div>

          <div style="text-align: center; margin: 30px 0;">
            <p>Questions? Contact our support team.</p>
            <p style="color: #6b7280; font-size: 14px;">
              Email: support@abayvims.com | Phone: +251-911-123456
            </p>
          </div>

          <hr style="border: none; border-top: 1px solid #e5e7eb; margin: 30px 0;">
          <p style="font-size: 12px; color: #9ca3af; text-align: center;">
            This is an automated reminder from VIMS Insurance Management System.<br>
            Please do not reply to this email.
          </p>
        </div>
      `;

      await EmailService.sendEmail(customer.email, emailSubject, emailBody);
      console.log(`Payment reminder email sent to ${customer.email}`);

    } catch (error) {
      console.error('Error sending payment reminder email:', error);
    }
  }
  async sendPaymentReminderSMS(paymentTransaction) {
    try {
      const contract = paymentTransaction.contractId;
      const customer = paymentTransaction.customerId;

      const smsMessage = `VIMS Insurance: Payment required for contract ${contract.contractNumber}. Amount: ${paymentTransaction.amount} ${paymentTransaction.currency}. Deadline: ${paymentTransaction.paymentDeadline.toLocaleDateString()}. Ref: ${paymentTransaction.transactionReference}`;

      await SMSService.sendSMS(customer.phone, smsMessage);
      console.log(`Payment reminder SMS sent to ${customer.phone}`);

    } catch (error) {
      console.error('Error sending payment reminder SMS:', error);
    }
  }
  async initiatePayment(req, res) {
    try {
      const { paymentTransactionId } = req.params;
      const customerId = req.user.id;
      const paymentTransaction = await PaymentTransaction.findById(paymentTransactionId)
        .populate('contractId')
        .populate('customerId');

      if (!paymentTransaction) {
        return res.status(404).json({
          success: false,
          message: 'Payment transaction not found'
        });
      }
      if (paymentTransaction.customerId._id.toString() !== customerId) {
        return res.status(403).json({
          success: false,
          message: 'Unauthorized access to payment transaction'
        });
      }
      if (paymentTransaction.status !== 'pending') {
        return res.status(400).json({
          success: false,
          message: 'Payment transaction is not in pending status'
        });
      }
      if (paymentTransaction.isExpired) {
        return res.status(400).json({
          success: false,
          message: 'Payment deadline has passed'
        });
      }
      
      if (!chapaService || !chapaService.isServiceConfigured()) {
        return res.status(503).json({
          success: false,
          message: 'Payment service is currently unavailable. Please contact support.',
          error: 'PAYMENT_SERVICE_NOT_CONFIGURED'
        });
      }

      const chapaPaymentData = {
        amount: paymentTransaction.amount,
        currency: paymentTransaction.currency,
        email: paymentTransaction.customerInfo.email,
        first_name: paymentTransaction.customerInfo.name.split(' ')[0],
        last_name: paymentTransaction.customerInfo.name.split(' ').slice(1).join(' ') || '',
        phone_number: paymentTransaction.customerInfo.phone,
        tx_ref: paymentTransaction.transactionReference,
        callback_url: `${process.env.BACKEND_URL}/api/payments/chapa/webhook`,
        return_url: `${process.env.FRONTEND_URL}/customer/payments/success?ref=${paymentTransaction.transactionReference}`,
        contract_id: paymentTransaction.contractId._id,
        description: `Payment for insurance contract ${paymentTransaction.contractId.contractNumber}`
      };
      const chapaResult = await chapaService.initializePayment(chapaPaymentData);

      if (!chapaResult.success) {
        return res.status(400).json({
          success: false,
          message: 'Failed to initialize payment',
          error: chapaResult.error
        });
      }
      paymentTransaction.status = 'processing';
      paymentTransaction.chapaTransactionId = chapaResult.tx_ref;
      paymentTransaction.chapaCheckoutUrl = chapaResult.checkout_url;
      paymentTransaction.chapaResponse = chapaResult.data;
      await paymentTransaction.save();

      res.json({
        success: true,
        message: 'Payment initialized successfully',
        data: {
          checkoutUrl: chapaResult.checkout_url,
          transactionReference: paymentTransaction.transactionReference,
          amount: paymentTransaction.amount,
          currency: paymentTransaction.currency
        }
      });

    } catch (error) {
      console.error('Initiate payment error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to initiate payment',
        error: error.message
      });
    }
  }
  async verifyPayment(req, res) {
    try {
      const { transactionReference } = req.params;
      const paymentTransaction = await PaymentTransaction.findOne({
        transactionReference
      }).populate('contractId').populate('customerId');

      if (!paymentTransaction) {
        return res.status(404).json({
          success: false,
          message: 'Payment transaction not found'
        });
      }
      
      if (!chapaService || !chapaService.isServiceConfigured()) {
        return res.status(503).json({
          success: false,
          message: 'Payment service is currently unavailable. Please contact support.',
          error: 'PAYMENT_SERVICE_NOT_CONFIGURED'
        });
      }
      
      const chapaVerification = await chapaService.verifyPayment(transactionReference);

      if (!chapaVerification.success) {
        return res.status(400).json({
          success: false,
          message: 'Payment verification failed',
          error: chapaVerification.error
        });
      }
      if (chapaVerification.verified) {
        await paymentTransaction.markAsCompleted(chapaVerification.transaction_data);
        await Contract.findByIdAndUpdate(paymentTransaction.contractId._id, {
          status: 'Paid',
          'workflow.paidAt': new Date(),
          'paymentDetails.status': 'completed',
          'paymentDetails.transactionId': transactionReference,
          'paymentDetails.paidAmount': paymentTransaction.amount
        });
        await this.handleSuccessfulPayment(paymentTransaction);

        res.json({
          success: true,
          message: 'Payment verified and completed successfully',
          data: {
            status: 'completed',
            amount: paymentTransaction.amount,
            currency: paymentTransaction.currency,
            paidAt: paymentTransaction.paymentCompletedAt
          }
        });

      } else {
        await paymentTransaction.markAsFailed('Payment verification failed');

        res.status(400).json({
          success: false,
          message: 'Payment verification failed',
          data: {
            status: 'failed',
            error: 'Payment not confirmed by gateway'
          }
        });
      }

    } catch (error) {
      console.error('Verify payment error:', error);
      res.status(500).json({
        success: false,
        message: 'Payment verification failed',
        error: error.message
      });
    }
  }
  async handleSuccessfulPayment(paymentTransaction) {
    try {
      const contract = paymentTransaction.contractId;
      const customer = paymentTransaction.customerId;
      await Notification.create({
        userId: customer._id,
        title: 'Payment Successful',
        message: `Your payment of ${paymentTransaction.amount} ${paymentTransaction.currency} for contract ${contract.contractNumber} has been processed successfully.`,
        type: 'payment_success',
        relatedId: paymentTransaction._id,
        relatedModel: 'PaymentTransaction'
      });
      const staffUsers = await User.find({ role: 'staff' });
      for (const staff of staffUsers) {
        await Notification.create({
          userId: staff._id,
          title: 'Payment Received',
          message: `Customer ${customer.fullName} completed payment for contract ${contract.contractNumber}. Amount: ${paymentTransaction.amount} ${paymentTransaction.currency}`,
          type: 'payment_notification',
          relatedId: paymentTransaction._id,
          relatedModel: 'PaymentTransaction'
        });
      }
      const adminUsers = await User.find({ role: 'admin' });
      for (const admin of adminUsers) {
        await Notification.create({
          userId: admin._id,
          title: 'Payment Completed',
          message: `Payment received for contract ${contract.contractNumber}. Customer: ${customer.fullName}, Amount: ${paymentTransaction.amount} ${paymentTransaction.currency}`,
          type: 'payment_notification',
          relatedId: paymentTransaction._id,
          relatedModel: 'PaymentTransaction'
        });
      }
      paymentTransaction.notifications.customerNotified = true;
      paymentTransaction.notifications.staffNotified = true;
      paymentTransaction.notifications.adminNotified = true;
      await paymentTransaction.save();

      console.log(`Payment success notifications sent for transaction: ${paymentTransaction.transactionReference}`);

    } catch (error) {
      console.error('Error handling successful payment:', error);
    }
  }
  async getPaymentTransaction(req, res) {
    try {
      const { paymentTransactionId } = req.params;
      const userId = req.user.id;
      const userRole = req.user.role;

      const paymentTransaction = await PaymentTransaction.findById(paymentTransactionId)
        .populate('contractId')
        .populate('customerId', 'fullName email phone')
        .populate('staffId', 'fullName email');

      if (!paymentTransaction) {
        return res.status(404).json({
          success: false,
          message: 'Payment transaction not found'
        });
      }
      if (userRole === 'customer' && paymentTransaction.customerId._id.toString() !== userId) {
        return res.status(403).json({
          success: false,
          message: 'Unauthorized access'
        });
      }

      res.json({
        success: true,
        data: paymentTransaction
      });

    } catch (error) {
      console.error('Get payment transaction error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to get payment transaction',
        error: error.message
      });
    }
  }
  async handleChapaWebhook(req, res) {
    try {
      if (!chapaService || !chapaService.isServiceConfigured()) {
        return res.status(503).json({
          success: false,
          message: 'Payment service is currently unavailable. Please contact support.',
          error: 'PAYMENT_SERVICE_NOT_CONFIGURED'
        });
      }
      
      const webhookData = req.body;
      const signature = req.headers['chapa-signature'];

      console.log('Chapa webhook received:', webhookData);
      const webhookResult = await chapaService.handleWebhook(webhookData, signature);

      if (!webhookResult.success) {
        return res.status(400).json({
          success: false,
          message: 'Invalid webhook'
        });
      }
      const paymentTransaction = await PaymentTransaction.findOne({
        transactionReference: webhookResult.tx_ref
      }).populate('contractId').populate('customerId');

      if (paymentTransaction) {

        await this.verifyPayment({ params: { transactionReference: webhookResult.tx_ref } }, {
          json: () => {},
          status: () => ({ json: () => {} })
        });
      }

      res.json({ success: true, message: 'Webhook processed' });

    } catch (error) {
      console.error('Webhook handler error:', error);
      res.status(500).json({
        success: false,
        message: 'Webhook processing failed',
        error: error.message
      });
    }
  }
}

export default new PaymentWorkflowController();