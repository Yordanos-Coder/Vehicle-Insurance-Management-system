import PaymentReminder from '../models/PaymentReminder.js';
import Payment from '../models/Payment.js';
import Contract from '../models/Contract.js';
import User from '../models/user.js';
import Notification from '../models/Notification.js';
import EnhancedChapaPaymentService from './EnhancedChapaPaymentService.js';
import EmailService from './EmailService.js';

class EnhancedPaymentService {
  constructor() {
    try {
      this.chapaService = new EnhancedChapaPaymentService();
    } catch (error) {
      console.warn('⚠️ Chapa payment service initialization failed in EnhancedPaymentService:', error.message);
      this.chapaService = null;
    }
  }
  async processPayment(paymentData) {
    if (!this.chapaService || !this.chapaService.isServiceConfigured()) {
      throw new Error('Payment service is not configured. Please contact support.');
    }
    
    const session = await Payment.startSession();
    session.startTransaction();

    try {
      const { reminderId, paymentMethod, transactionId, amount, notes, customerData } = paymentData;

      console.log('🔄 Starting enhanced payment processing...');
      console.log('Payment data:', { reminderId, paymentMethod, amount, transactionId });
      const reminder = await this.validatePaymentReminder(reminderId);
      console.log('✅ Payment reminder validated:', reminder.reminderNumber);
      await this.validatePaymentAmount(reminder, amount);
      console.log('✅ Payment amount validated');
      await this.checkDuplicateTransaction(transactionId, reminderId);
      console.log('✅ No duplicate transaction found');
      let paymentResult;
      if (paymentMethod === 'chapa') {
        paymentResult = await this.processChapaPayment(reminder, amount, customerData, session);
      } else {
        throw new Error('Only Chapa payment method is supported. Please use Chapa to complete your payment.');
      }

      console.log('✅ Payment processed successfully:', paymentResult.transactionId);
      await this.updatePaymentStatus(reminder, paymentResult, session);
      console.log('✅ Payment status updated');
      await this.sendPaymentNotifications(paymentResult, reminder);
      console.log('✅ Notifications sent');

      await session.commitTransaction();
      console.log('✅ Transaction committed successfully');

      return {
        success: true,
        payment: paymentResult,
        message: 'Payment processed successfully',
        transactionId: paymentResult.transactionId,
        status: paymentResult.status
      };

    } catch (error) {
      await session.abortTransaction();
      console.error('❌ Payment processing failed:', error);
      await this.logPaymentError(paymentData, error);
      const userMessage = this.getUserFriendlyErrorMessage(error);
      
      return {
        success: false,
        error: userMessage,
        details: error.message,
        code: error.code || 'PAYMENT_FAILED'
      };
    } finally {
      session.endSession();
    }
  }
  async validatePaymentReminder(reminderId) {
    if (!reminderId) {
      throw new Error('Payment reminder ID is required');
    }

    const reminder = await PaymentReminder.findById(reminderId)
      .populate('contractId')
      .populate('customerId');

    if (!reminder) {
      throw new Error('Payment reminder not found');
    }

    if (reminder.status === 'paid') {
      throw new Error('Payment has already been completed for this reminder');
    }

    if (reminder.status === 'cancelled') {
      throw new Error('This payment reminder has been cancelled');
    }

    if (!reminder.contractId) {
      throw new Error('Payment reminder does not have a valid contract associated');
    }

    if (!reminder.customerId) {
      throw new Error('Payment reminder does not have a valid customer associated');
    }

    return reminder;
  }
  async validatePaymentAmount(reminder, amount) {
    if (!amount || amount <= 0) {
      throw new Error('Payment amount must be greater than zero');
    }

    const remainingAmount = reminder.paymentAmount - (reminder.paidAmount || 0);
    
    if (remainingAmount <= 0) {
      throw new Error('No outstanding amount remaining for this payment reminder');
    }

    if (amount > remainingAmount) {
      throw new Error(`Payment amount (${amount.toLocaleString()} ETB) cannot exceed remaining balance (${remainingAmount.toLocaleString()} ETB)`);
    }

    if (reminder.minimumPaymentAmount && amount < reminder.minimumPaymentAmount) {
      throw new Error(`Payment amount (${amount.toLocaleString()} ETB) is below minimum required amount (${reminder.minimumPaymentAmount.toLocaleString()} ETB)`);
    }

    return true;
  }
  async checkDuplicateTransaction(transactionId, reminderId) {
    if (!transactionId) {
      return;
    }

    const existingPayment = await Payment.findOne({
      transactionId: transactionId,
      status: { $in: ['completed', 'processing', 'pending'] }
    });

    if (existingPayment) {

      if (existingPayment.reminderId?.toString() === reminderId) {
        console.log('⚠️ Duplicate transaction for same reminder - allowing retry');
        return;
      }
      throw new Error(`Transaction ID ${transactionId} has already been used for another payment`);
    }

    return true;
  }
  async processChapaPayment(reminder, amount, customerData, session) {
    try {
      console.log('💳 Processing Chapa payment...');
      
      const chapaPaymentData = {
        contractId: reminder.contractId._id,
        customerId: reminder.customerId._id,
        amount: amount,
        currency: 'ETB',
        description: `Payment for contract ${reminder.contractId.contractNumber} - Reminder ${reminder.reminderNumber}`,
        callbackUrl: `${process.env.BACKEND_URL}/api/payment-reminders/chapa/callback`,
        returnUrl: `${process.env.FRONTEND_URL}/customer/payment-success`,
        ...customerData
      };

      console.log('🔄 Calling Chapa service with data:', chapaPaymentData);

      let chapaResult;
      try {
        chapaResult = await this.chapaService.initializePayment(chapaPaymentData);
      } catch (chapaError) {
        console.error('❌ Chapa service error:', chapaError);
        if (chapaError.message.includes('validation.email')) {
          throw new Error('Invalid email format. Please contact support to update your email address.');
        } else if (chapaError.message.includes('Chapa API Error (400)')) {
          throw new Error('Payment request validation failed. Please check your information and try again.');
        } else if (chapaError.message.includes('Chapa API Error (401)')) {
          throw new Error('Payment gateway authentication failed. Please contact support.');
        } else if (chapaError.message.includes('Failed to connect')) {
          throw new Error('Payment gateway is temporarily unavailable. Please try again later or contact support.');
        } else {
          throw new Error('Payment gateway is temporarily unavailable. Please try again later or use an alternative payment method.');
        }
      }
      
      console.log('📡 Chapa service response:', chapaResult);
      
      if (!chapaResult.success) {
        console.error('❌ Chapa initialization failed:', chapaResult);
        throw new Error(`Chapa payment initialization failed: ${chapaResult.message || 'Unknown error'}`);
      }
      const payment = await Payment.findById(chapaResult.paymentId).session(session);
      
      if (!payment) {
        throw new Error('Payment record not found after Chapa initialization');
      }
      payment.reminderId = reminder._id;
      payment.policyId = reminder.contractId.policyId;
      await payment.save({ session });

      console.log('✅ Payment record updated with reminder info:', payment._id);

      return {
        ...payment.toObject(),
        chapaCheckoutUrl: chapaResult.checkoutUrl,
        requiresRedirect: true
      };

    } catch (error) {
      console.error('❌ Chapa payment processing failed:', error);
      if (error.message.includes('Chapa API Error')) {
        throw new Error('Payment gateway is temporarily unavailable. Please try again later or contact support.');
      } else if (error.message.includes('Failed to connect')) {
        throw new Error('Unable to connect to payment gateway. Please check your internet connection and try again.');
      } else if (error.message.includes('Authentication failed')) {
        throw new Error('Payment gateway authentication failed. Please contact support.');
      } else {
        throw new Error(`Payment processing failed: ${error.message}`);
      }
    }
  }
  async processDirectPayment(reminder, paymentMethod, amount, transactionId, notes, session) {
    try {
      console.log(`💰 Processing direct payment via ${paymentMethod}...`);
      if (!transactionId) {
        transactionId = `${paymentMethod.toUpperCase()}-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
      }
      const payment = new Payment({
        transactionId: transactionId,
        customerId: reminder.customerId._id,
        contractId: reminder.contractId._id,
        reminderId: reminder._id,
        policyId: reminder.contractId.policyId,
        amount: amount,
        currency: 'ETB',
        paymentMethod: paymentMethod,
        paymentType: 'premium',
        status: 'completed',
        description: `Payment for contract ${reminder.contractId.contractNumber}`,
        paidAt: new Date(),
        notes: notes ? [{
          message: notes,
          addedBy: reminder.customerId._id,
          addedAt: new Date()
        }] : []
      });

      await payment.save({ session });

      console.log(`✅ Direct payment completed: ${transactionId}`);
      return payment.toObject();

    } catch (error) {
      console.error('❌ Direct payment processing failed:', error);
      throw new Error(`Direct payment failed: ${error.message}`);
    }
  }
  async updatePaymentStatus(reminder, payment, session) {
    try {

      const newPaidAmount = (reminder.paidAmount || 0) + payment.amount;
      const newRemainingAmount = reminder.paymentAmount - newPaidAmount;
      reminder.paymentHistory.push({
        amount: payment.amount,
        paymentDate: payment.paidAt || new Date(),
        paymentMethod: payment.paymentMethod,
        transactionId: payment.transactionId,
        notes: payment.notes?.[0]?.message || '',
        processedBy: reminder.customerId._id
      });

      reminder.paidAmount = newPaidAmount;
      reminder.remainingAmount = newRemainingAmount;
      if (newRemainingAmount <= 0) {
        reminder.status = 'paid';
      } else {
        reminder.status = 'partially_paid';
      }

      await reminder.save({ session });
      const contract = await Contract.findById(reminder.contractId._id).session(session);
      const contractTotalPaid = (contract.paymentDetails?.totalPaid || 0) + payment.amount;
      const contractOutstanding = (contract.premiumAmount || 0) - contractTotalPaid;
      let newStatus = contract.status;
      if (contractOutstanding <= 0) {
        if (['pending', 'submitted', 'under_review', 'payment_pending'].includes(contract.status)) {
          newStatus = 'active';
        } else if (contract.status === 'approved') {
          newStatus = 'active';
        } else {
          newStatus = 'paid';
        }
      } else {
        if (['pending', 'submitted', 'under_review'].includes(contract.status)) {
          newStatus = 'payment_pending';
        }
      }

      await Contract.findByIdAndUpdate(
        reminder.contractId._id,
        {
          'paymentDetails.totalPaid': contractTotalPaid,
          'paymentDetails.outstandingAmount': contractOutstanding,
          paymentStatus: contractOutstanding <= 0 ? 'completed' : 'partial',
          status: newStatus,
          paymentDate: contractOutstanding <= 0 ? new Date() : contract.paymentDate,
          ...(contractOutstanding <= 0 && ['pending', 'submitted', 'under_review'].includes(contract.status) && {
            approvalDate: new Date(),
            approvedBy: 'system',
            approvalNotes: 'Auto-approved after full payment received'
          })
        },
        { session }
      );

      console.log(`✅ Payment status updated - Reminder: ${reminder.status}, Contract: ${newStatus}`);

    } catch (error) {
      console.error('❌ Failed to update payment status:', error);
      throw new Error(`Failed to update payment status: ${error.message}`);
    }
  }
  async sendPaymentNotifications(payment, reminder) {
    try {
      const isFullyPaid = reminder.status === 'paid';
      const customer = reminder.customerId;
      const contract = reminder.contractId;
      await Notification.create({
        recipient: customer._id,
        recipientRole: 'customer',
        senderRole: 'system',
        title: isFullyPaid ? 'Payment Completed' : 'Payment Received',
        message: `Your payment of ${payment.amount.toLocaleString()} ETB has been processed successfully for contract ${contract.contractNumber}`,
        type: 'payment_completed',
        category: 'payment',
        priority: 'medium',
        relatedEntities: {
          paymentId: payment._id
        }
      });
      const staffUsers = await User.find({ role: { $in: ['staff', 'admin'] } });
      for (const user of staffUsers) {
        await Notification.create({
          recipient: user._id,
          recipientRole: user.role,
          senderRole: 'system',
          title: `Payment ${isFullyPaid ? 'Completed' : 'Received'}`,
          message: `Customer ${customer.fullName} ${isFullyPaid ? 'completed' : 'made'} payment for contract ${contract.contractNumber}. Amount: ${payment.amount.toLocaleString()} ETB`,
          type: 'payment_completed',
          category: 'payment',
          priority: 'medium',
          relatedEntities: {
            paymentId: payment._id
          }
        });
      }
      if (customer.email) {
        await this.sendPaymentConfirmationEmail(payment, reminder, isFullyPaid);
      }

      console.log('✅ Payment notifications sent successfully');

    } catch (error) {
      console.error('❌ Failed to send payment notifications:', error);

    }
  }
  async sendPaymentConfirmationEmail(payment, reminder, isFullyPaid) {
    try {
      const customer = reminder.customerId;
      const contract = reminder.contractId;

      const emailSubject = `Payment ${isFullyPaid ? 'Completed' : 'Received'} - Contract ${contract.contractNumber}`;
      const emailBody = `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
          <div style="text-align: center; margin-bottom: 30px;">
            <h1 style="color: ${isFullyPaid ? '#059669' : '#f59e0b'};">
              ${isFullyPaid ? '✅ Payment Completed' : '💰 Payment Received'}
            </h1>
            <p style="color: #6b7280; font-size: 16px;">
              Your payment has been processed successfully
            </p>
          </div>
          
          <div style="background: ${isFullyPaid ? '#f0fdf4' : '#fef3c7'}; border: 1px solid ${isFullyPaid ? '#bbf7d0' : '#fed7aa'}; border-radius: 8px; padding: 20px; margin: 20px 0;">
            <h2 style="color: ${isFullyPaid ? '#059669' : '#f59e0b'}; margin-top: 0;">Payment Details</h2>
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
                <td style="padding: 8px 0; color: ${isFullyPaid ? '#059669' : '#f59e0b'}; font-weight: bold;">
                  ${payment.amount.toLocaleString()} ETB
                </td>
              </tr>
              <tr>
                <td style="padding: 8px 0; font-weight: bold;">Payment Date:</td>
                <td style="padding: 8px 0;">${(payment.paidAt || new Date()).toLocaleDateString()}</td>
              </tr>
              <tr>
                <td style="padding: 8px 0; font-weight: bold;">Payment Method:</td>
                <td style="padding: 8px 0;">${payment.paymentMethod.replace('_', ' ').toUpperCase()}</td>
              </tr>
              <tr>
                <td style="padding: 8px 0; font-weight: bold;">Status:</td>
                <td style="padding: 8px 0;">${isFullyPaid ? 'Fully Paid' : 'Partially Paid'}</td>
              </tr>
            </table>
          </div>

          ${isFullyPaid 
            ? '<div style="background: #ecfdf5; border: 1px solid #bbf7d0; border-radius: 8px; padding: 15px; margin: 20px 0;"><p style="margin: 0; color: #059669;"><strong>🎉 Congratulations!</strong> Your contract is now fully paid and active. You will receive your policy documents shortly.</p></div>'
            : '<div style="background: #fffbeb; border: 1px solid #fed7aa; border-radius: 8px; padding: 15px; margin: 20px 0;"><p style="margin: 0; color: #f59e0b;"><strong>📋 Next Steps:</strong> Please complete the remaining balance to fully activate your insurance policy.</p></div>'
          }

          <div style="text-align: center; margin: 30px 0;">
            <p>Thank you for choosing VIMS Insurance!</p>
            <p style="color: #6b7280; font-size: 14px;">
              If you have any questions, please contact our support team.
            </p>
          </div>
        </div>
      `;

      await EmailService.sendEmail(customer.email, emailSubject, emailBody);
      console.log(`✅ Payment confirmation email sent to ${customer.email}`);

    } catch (error) {
      console.error('❌ Failed to send payment confirmation email:', error);
    }
  }
  async logPaymentError(paymentData, error) {
    try {
      const errorLog = {
        timestamp: new Date(),
        paymentData: {
          reminderId: paymentData.reminderId,
          paymentMethod: paymentData.paymentMethod,
          amount: paymentData.amount,
          transactionId: paymentData.transactionId
        },
        error: {
          message: error.message,
          stack: error.stack,
          code: error.code
        },
        userAgent: paymentData.customerData?.userAgent,
        ipAddress: paymentData.customerData?.ipAddress
      };

      console.error('💾 Payment Error Log:', JSON.stringify(errorLog, null, 2));
    } catch (logError) {
      console.error('❌ Failed to log payment error:', logError);
    }
  }
  getUserFriendlyErrorMessage(error) {
    const errorMessage = error.message.toLowerCase();

    if (errorMessage.includes('payment reminder not found')) {
      return 'The payment reminder could not be found. Please refresh the page and try again.';
    }

    if (errorMessage.includes('already been completed')) {
      return 'This payment has already been completed. Please refresh the page to see the updated status.';
    }

    if (errorMessage.includes('exceed') && errorMessage.includes('balance')) {
      return 'The payment amount exceeds the remaining balance. Please check the amount and try again.';
    }

    if (errorMessage.includes('minimum') && errorMessage.includes('amount')) {
      return 'The payment amount is below the minimum required. Please increase the amount and try again.';
    }

    if (errorMessage.includes('chapa') && errorMessage.includes('failed')) {
      return 'Payment gateway is temporarily unavailable. Please try again later or use an alternative payment method.';
    }

    if (errorMessage.includes('network') || errorMessage.includes('timeout')) {
      return 'Network connection issue. Please check your internet connection and try again.';
    }

    if (errorMessage.includes('insufficient funds')) {
      return 'Insufficient funds in your account. Please check your balance and try again.';
    }

    if (errorMessage.includes('duplicate')) {
      return 'This transaction has already been processed. Please check your payment history.';
    }
    return 'Payment processing failed. Please try again or contact support if the problem persists.';
  }
  async verifyPaymentStatus(transactionId) {
    try {
      const payment = await Payment.findOne({
        $or: [
          { transactionId: transactionId },
          { chapaReference: transactionId },
          { chapaTransactionId: transactionId }
        ]
      }).populate('contractId').populate('customerId').populate('reminderId');

      if (!payment) {
        return { found: false, message: 'Payment not found' };
      }
      if (payment.paymentMethod === 'chapa' && payment.status === 'pending') {
        try {
          const chapaResult = await this.chapaService.verifyPayment(transactionId);
          
          if (chapaResult.success && chapaResult.status === 'completed') {

            payment.status = 'completed';
            payment.paidAt = new Date();
            payment.gatewayResponse = chapaResult.chapaData;
            await payment.save();
            if (payment.reminderId) {
              await this.updatePaymentStatus(payment.reminderId, payment);
            }
            await this.sendPaymentNotifications(payment, payment.reminderId);
          }
        } catch (chapaError) {
          console.error('❌ Chapa verification failed:', chapaError);
        }
      }

      return {
        found: true,
        payment: payment,
        status: payment.status,
        verified: true
      };

    } catch (error) {
      console.error('❌ Payment verification failed:', error);
      return { found: false, error: error.message };
    }
  }
}

export default EnhancedPaymentService;