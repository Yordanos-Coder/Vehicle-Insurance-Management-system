import PaymentReminder from '../models/PaymentReminder.js';
import Contract from '../models/Contract.js';
import Payment from '../models/Payment.js';
import User from '../models/user.js';
import Notification from '../models/Notification.js';
import ReminderAuditLog from '../models/ReminderAuditLog.js';
import EmailService from './EmailService.js';
import SMSService from './SMSService.js';
import EnhancedChapaPaymentService from './EnhancedChapaPaymentService.js';

class PaymentReminderService {

  static async createPaymentReminder(contractId, staffId, paymentDetails = {}) {
    try {
      const contract = await Contract.findById(contractId).populate('customerId');
      if (!contract) {
        throw new Error('Contract not found');
      }

      if (!contract.customerId) {
        throw new Error('Contract does not have a valid customer assigned');
      }
      const existingReminder = await PaymentReminder.findOne({
        contractId,
        status: { $nin: ['paid', 'cancelled'] }
      });

      if (existingReminder) {
        throw new Error('Active payment reminder already exists for this contract');
      }
      let baseAmount = 0;
      if (paymentDetails.amount) {
        baseAmount = paymentDetails.amount;
      } else if (contract.premiumAmount && contract.premiumAmount > 0) {
        baseAmount = contract.premiumAmount;
      } else if (contract.premiumCalculation?.annualPremiumAmount) {
        baseAmount = contract.premiumCalculation.annualPremiumAmount;
      } else {

        throw new Error('Payment amount must be specified. Contract does not have a calculated premium amount.');
      }

      const processingFee = baseAmount * 0.02;
      const totalAmount = baseAmount + processingFee;
      const totalPaid = contract.paymentDetails?.totalPaid || 0;
      const outstandingAmount = totalAmount - totalPaid;

      if (outstandingAmount <= 0) {
        throw new Error('No outstanding amount for this contract');
      }
      const dueDate = new Date();
      dueDate.setDate(dueDate.getDate() + 30);
      const defaultPaymentMethods = [
        {
          method: 'bank_transfer',
          details: 'Bank: Commercial Bank of Ethiopia, Account: 1000123456789, Account Name: VIMS Insurance'
        },
        {
          method: 'mobile_money',
          details: 'M-Birr: *847*1234# or Telebirr: *127*1234#'
        },
        {
          method: 'online',
          details: 'Pay online through our secure payment portal'
        }
      ];
      const reminderCount = await PaymentReminder.countDocuments();
      const reminderNumber = `PR${String(reminderCount + 1).padStart(6, '0')}`;
      const paymentType = paymentDetails.paymentType || 'full';
      const allowPartialPayment = paymentDetails.allowPartialPayment !== false;
      const minimumPaymentAmount = paymentDetails.minimumPaymentAmount || Math.floor(outstandingAmount * 0.3);

      const reminder = new PaymentReminder({
        contractId,
        customerId: contract.customerId._id,
        staffId,
        reminderNumber,
        paymentAmount: paymentDetails.amount || outstandingAmount,
        dueDate: paymentDetails.dueDate || dueDate,
        paymentMethods: paymentDetails.methods || defaultPaymentMethods,
        reminderType: 'initial',
        paymentType,
        allowPartialPayment,
        minimumPaymentAmount: allowPartialPayment ? minimumPaymentAmount : outstandingAmount,
        remainingAmount: paymentDetails.amount || outstandingAmount,
        notes: paymentDetails.notes || 'Initial payment reminder for approved contract',
        createdBy: staffId
      });

      await reminder.save();
      await Contract.findByIdAndUpdate(contractId, {
        'paymentDetails.outstandingAmount': outstandingAmount,
        status: 'payment_pending'
      });
      await this.sendPaymentReminder(reminder._id);
      
      // Create audit log entry
      await ReminderAuditLog.create({
        contractId,
        customerId: contract.customerId._id,
        reminderId: reminder._id,
        eventType: 'MANUAL_ACTIVATION',
        reminderType: 'manual',
        eventData: {
          staffId,
          reminderNumber: reminder.reminderNumber,
          paymentAmount: reminder.paymentAmount,
          notes: 'Payment reminder created and sent by staff'
        },
        auditTrail: {
          createdBy: 'staff',
          createdByUserId: staffId,
          source: 'PaymentReminderService'
        }
      });
      
      await this.notifyStaffReminderSent(reminder);

      return reminder;
    } catch (error) {
      console.error('Error creating payment reminder:', error);
      throw error;
    }
  }
  static async sendPaymentReminder(reminderId) {
    try {
      const reminder = await PaymentReminder.findById(reminderId)
        .populate('contractId')
        .populate('customerId')
        .populate('staffId');

      if (!reminder) {
        throw new Error('Payment reminder not found');
      }

      const customer = reminder.customerId;
      const contract = reminder.contractId;
      const staff = reminder.staffId;
      const emailSubject = `Payment Reminder - Contract ${contract.contractNumber}`;
      const emailBody = `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #2563eb;">Payment Reminder</h2>
          
          <p>Dear ${customer.fullName},</p>
          
          <p>This is a reminder that your insurance contract payment is due. Please find the details below:</p>
          
          <div style="background: #f3f4f6; padding: 20px; border-radius: 8px; margin: 20px 0;">
            <h3 style="margin-top: 0;">Payment Details</h3>
            <p><strong>Contract Number:</strong> ${contract.contractNumber}</p>
            <p><strong>Reminder Number:</strong> ${reminder.reminderNumber}</p>
            <p><strong>Amount Due:</strong> ${reminder.paymentAmount.toLocaleString()} ${reminder.currency}</p>
            <p><strong>Due Date:</strong> ${reminder.dueDate.toLocaleDateString()}</p>
            <p><strong>Vehicle:</strong> ${contract.vehicleDetails?.make} ${contract.vehicleDetails?.model}</p>
          </div>
          
          <h3>Payment Methods:</h3>
          <ul>
            ${reminder.paymentMethods.map(method => 
              `<li><strong>${method.method.replace('_', ' ').toUpperCase()}:</strong> ${method.details}</li>`
            ).join('')}
          </ul>
          
          <div style="background: #fef3c7; padding: 15px; border-radius: 8px; margin: 20px 0;">
            <p><strong>Important:</strong> Please complete your payment by the due date to avoid policy cancellation.</p>
          </div>
          
          <p>If you have any questions, please contact our staff member:</p>
          <p><strong>${staff.fullName}</strong><br>
          Email: ${staff.email}<br>
          Phone: ${staff.phone || 'N/A'}</p>
          
          <p>Thank you for choosing VIMS Insurance.</p>
          
          <hr style="margin: 30px 0;">
          <p style="font-size: 12px; color: #6b7280;">
            This is an automated message from VIMS Insurance Management System.
          </p>
        </div>
      `;
      let emailSent = false;
      if (customer.email) {
        try {
          await EmailService.sendEmail(
            customer.email,
            emailSubject,
            emailBody
          );
          emailSent = true;
        } catch (error) {
          console.error('Failed to send payment reminder email:', error);
        }
      }
      let smsSent = false;
      if (customer.phone) {
        const smsMessage = `VIMS Payment Reminder: Contract ${contract.contractNumber}, Amount: ${reminder.paymentAmount} ${reminder.currency}, Due: ${reminder.dueDate.toLocaleDateString()}. Reminder #${reminder.reminderNumber}`;
        try {
          await SMSService.sendSMS(customer.phone, smsMessage);
          smsSent = true;
        } catch (error) {
          console.error('Failed to send payment reminder SMS:', error);
        }
      }
      await PaymentReminder.findByIdAndUpdate(reminderId, {
        emailSent,
        smsSent,
        status: 'sent'
      });
      
      // Create audit log entry for reminder delivery
      await ReminderAuditLog.create({
        contractId: contract._id,
        customerId: customer._id,
        reminderId,
        eventType: emailSent || smsSent ? 'REMINDER_DELIVERED' : 'REMINDER_FAILED',
        reminderType: 'manual',
        deliveryStatus: {
          email: {
            attempted: !!customer.email,
            successful: emailSent,
            timestamp: emailSent ? new Date() : null
          },
          sms: {
            attempted: !!customer.phone,
            successful: smsSent,
            timestamp: smsSent ? new Date() : null
          },
          inApp: {
            attempted: true,
            successful: true,
            timestamp: new Date()
          }
        },
        eventData: {
          staffId: staff._id,
          reminderNumber: reminder.reminderNumber,
          paymentAmount: reminder.paymentAmount,
          notes: 'Payment reminder sent to customer'
        },
        auditTrail: {
          createdBy: 'system',
          source: 'PaymentReminderService'
        }
      });
      
      await Notification.create({
        recipient: customer._id,
        recipientRole: 'customer',
        sender: staff._id,
        senderRole: 'staff',
        title: 'Payment Reminder',
        message: `Payment due for contract ${contract.contractNumber}. Amount: ${reminder.paymentAmount} ${reminder.currency}`,
        type: 'payment_due',
        category: 'payment',
        priority: 'high',
        relatedEntities: {
          paymentId: reminderId
        },
        channels: {
          inApp: { enabled: true },
          email: { enabled: !!customer.email },
          sms: { enabled: !!customer.phone }
        }
      });

      return { emailSent, smsSent };
    } catch (error) {
      console.error('Error sending payment reminder:', error);
      throw error;
    }
  }
  static async processPayment(paymentData) {
    try {
      const { reminderId, paymentMethod, transactionId, amount, notes } = paymentData;

      const reminder = await PaymentReminder.findById(reminderId)
        .populate('contractId')
        .populate('customerId');

      if (!reminder) {
        throw new Error('Payment reminder not found');
      }

      if (!reminder.contractId) {
        throw new Error('Payment reminder does not have a valid contract associated');
      }

      if (!reminder.customerId) {
        throw new Error('Payment reminder does not have a valid customer associated');
      }

      const remainingAmount = reminder.paymentAmount - (reminder.paidAmount || 0);
      
      if (amount > remainingAmount) {
        throw new Error('Payment amount exceeds remaining balance');
      }

      if (reminder.minimumPaymentAmount && amount < reminder.minimumPaymentAmount && amount < remainingAmount) {
        throw new Error(`Minimum payment amount is ${reminder.minimumPaymentAmount} ETB`);
      }
      const payment = new Payment({
        contractId: reminder.contractId._id,
        customerId: reminder.customerId._id,
        reminderId: reminder._id,
        policyId: reminder.contractId.policyId || null,
        amount: amount,
        paymentMethod,
        paymentType: 'premium',
        transactionId,
        status: 'completed',
        description: notes || `Payment for contract ${reminder.contractId.contractNumber || 'Unknown'}`,
        currency: 'ETB',
        paymentDate: new Date(),
        notes: notes ? [{
          message: notes,
          addedBy: reminder.customerId._id,
          addedAt: new Date()
        }] : []
      });

      await payment.save();
      const newPaidAmount = (reminder.paidAmount || 0) + amount;
      const newRemainingAmount = reminder.paymentAmount - newPaidAmount;
      reminder.paymentHistory.push({
        amount: amount,
        paymentDate: new Date(),
        paymentMethod,
        transactionId,
        notes,
        processedBy: reminder.customerId._id
      });

      reminder.paidAmount = newPaidAmount;
      reminder.remainingAmount = newRemainingAmount;
      if (newRemainingAmount <= 0) {
        reminder.status = 'paid';
      } else {
        reminder.status = 'partially_paid';
      }

      await reminder.save();
      const contract = await Contract.findById(reminder.contractId._id);
      const contractTotalPaid = (contract.paymentDetails?.totalPaid || 0) + amount;
      const contractOutstanding = (contract.premiumAmount || 0) - contractTotalPaid;
      let newStatus = contract.status;
      if (contractOutstanding <= 0) {

        if (['pending', 'submitted', 'under_review', 'payment_pending'].includes(contract.status)) {
          newStatus = 'approved'; // Auto-approve instead of 'active'
        } else if (contract.status === 'approved') {
          newStatus = 'active';
        } else {
          newStatus = 'approved'; // Auto-approve for other statuses too
        }
      } else {

        if (['pending', 'submitted', 'under_review'].includes(contract.status)) {
          newStatus = 'payment_pending';
        }

      }

      await Contract.findByIdAndUpdate(reminder.contractId._id, {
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
      });
      await this.notifyPaymentCompleted(payment, reminder.status === 'paid');

      return payment;
    } catch (error) {
      console.error('Error processing payment:', error);
      throw error;
    }
  }
  static async initializeChapaPayment(reminderId, paymentAmount, customerData) {
    try {
      const reminder = await PaymentReminder.findById(reminderId)
        .populate('contractId')
        .populate('customerId');

      if (!reminder) {
        throw new Error('Payment reminder not found');
      }

      if (!reminder.contractId) {
        throw new Error('Payment reminder does not have a valid contract associated');
      }

      if (!reminder.customerId) {
        throw new Error('Payment reminder does not have a valid customer associated');
      }

      const remainingAmount = reminder.paymentAmount - (reminder.paidAmount || 0);
      
      if (paymentAmount > remainingAmount) {
        throw new Error('Payment amount exceeds remaining balance');
      }

      if (reminder.minimumPaymentAmount && paymentAmount < reminder.minimumPaymentAmount && paymentAmount < remainingAmount) {
        throw new Error(`Minimum payment amount is ${reminder.minimumPaymentAmount} ETB`);
      }

      let chapaService;
      try {
        chapaService = new EnhancedChapaPaymentService();
        if (!chapaService.isServiceConfigured()) {
          throw new Error('Chapa payment service is not configured');
        }
      } catch (error) {
        throw new Error(`Payment service unavailable: ${error.message}`);
      }
      
      const paymentData = {
        contractId: reminder.contractId._id,
        customerId: reminder.customerId._id,
        amount: paymentAmount,
        currency: 'ETB',
        description: `Payment for contract ${reminder.contractId.contractNumber || 'Unknown'} - Reminder ${reminder.reminderNumber}`,
        callbackUrl: `${process.env.BACKEND_URL}/api/payment-reminders/chapa/callback`,
        returnUrl: `${process.env.FRONTEND_URL}/customer/payment-reminders/success`,
        ...customerData
      };

      const result = await chapaService.initializePayment(paymentData);
      await PaymentReminder.findByIdAndUpdate(reminderId, {
        $push: {
          paymentHistory: {
            amount: paymentAmount,
            paymentDate: new Date(),
            paymentMethod: 'chapa',
            transactionId: result.transactionReference,
            notes: 'Chapa payment initialized',
            processedBy: reminder.customerId._id
          }
        }
      });

      return result;
    } catch (error) {
      console.error('Error initializing Chapa payment:', error);
      throw error;
    }
  }
  static async verifyChapaPayment(txRef) {
    try {
      let chapaService;
      try {
        chapaService = new EnhancedChapaPaymentService();
        if (!chapaService.isServiceConfigured()) {
          throw new Error('Chapa payment service is not configured');
        }
      } catch (error) {
        throw new Error(`Payment service unavailable: ${error.message}`);
      }
      const verificationResult = await chapaService.verifyPayment(txRef);

      if (verificationResult.success) {
        const payment = verificationResult.payment;
        const reminder = await PaymentReminder.findOne({
          contractId: payment.contractId,
          status: { $nin: ['paid', 'cancelled'] }
        });

        if (reminder) {

          const newPaidAmount = (reminder.paidAmount || 0) + payment.amount;
          const newRemainingAmount = reminder.paymentAmount - newPaidAmount;
          
          reminder.paidAmount = newPaidAmount;
          reminder.remainingAmount = newRemainingAmount;
          reminder.status = newRemainingAmount <= 0 ? 'paid' : 'partially_paid';
          const existingHistoryIndex = reminder.paymentHistory.findIndex(
            h => h.transactionId === txRef
          );
          
          if (existingHistoryIndex >= 0) {
            reminder.paymentHistory[existingHistoryIndex].notes = 'Chapa payment completed successfully';
          } else {
            reminder.paymentHistory.push({
              amount: payment.amount,
              paymentDate: payment.paidAt,
              paymentMethod: 'chapa',
              transactionId: txRef,
              notes: 'Chapa payment completed',
              processedBy: payment.customerId
            });
          }

          await reminder.save();
          const contract = await Contract.findById(payment.contractId);
          const contractTotalPaid = (contract.paymentDetails?.totalPaid || 0) + payment.amount;
          const contractOutstanding = (contract.premiumAmount || 0) - contractTotalPaid;
          let newStatus = contract.status;
          if (contractOutstanding <= 0) {

            if (['pending', 'submitted', 'under_review', 'payment_pending'].includes(contract.status)) {
              newStatus = 'approved'; // Auto-approve instead of 'active'
            } else if (contract.status === 'approved') {
              newStatus = 'active';
            } else {
              newStatus = 'approved'; // Auto-approve for other statuses too
            }
          } else {

            if (['pending', 'submitted', 'under_review'].includes(contract.status)) {
              newStatus = 'payment_pending';
            }

          }

          await Contract.findByIdAndUpdate(payment.contractId, {
            'paymentDetails.totalPaid': contractTotalPaid,
            'paymentDetails.outstandingAmount': contractOutstanding,
            paymentStatus: contractOutstanding <= 0 ? 'completed' : 'partial',
            status: newStatus,

            ...(contractOutstanding <= 0 && ['pending', 'submitted', 'under_review'].includes(contract.status) && {
              approvalDate: new Date(),
              approvedBy: 'system',
              approvalNotes: 'Auto-approved after full payment received'
            })
          });
          await this.notifyPaymentCompleted(payment, reminder.status === 'paid');
        }
      }

      return verificationResult;
    } catch (error) {
      console.error('Error verifying Chapa payment:', error);
      throw error;
    }
  }
  static async notifyStaffReminderSent(reminder) {
    try {
      const contract = await Contract.findById(reminder.contractId);
      await Notification.create({
        recipient: reminder.staffId,
        recipientRole: 'staff',
        senderRole: 'system',
        title: 'Payment Reminder Sent',
        message: `Payment reminder ${reminder.reminderNumber} sent to customer for contract ${contract.contractNumber}`,
        type: 'general_announcement',
        category: 'payment',
        priority: 'medium',
        relatedEntities: {
          paymentId: reminder._id
        }
      });
      const adminUsers = await User.find({ role: 'admin' });
      for (const admin of adminUsers) {
        await Notification.create({
          recipient: admin._id,
          recipientRole: 'admin',
          senderRole: 'system',
          title: 'Payment Reminder Sent',
          message: `Staff sent payment reminder for contract ${contract.contractNumber}. Amount: ${reminder.paymentAmount} ${reminder.currency}`,
          type: 'general_announcement',
          category: 'payment',
          priority: 'medium',
          relatedEntities: {
            paymentId: reminder._id
          }
        });
      }
    } catch (error) {
      console.error('Error notifying staff about reminder:', error);
    }
  }
  static async notifyPaymentCompleted(payment, isFullyPaid = true) {
    try {
      const contract = await Contract.findById(payment.contractId);
      const reminder = await PaymentReminder.findById(payment.reminderId).populate('staffId');

      if (!contract) {
        console.error('Contract not found for payment notification');
        return;
      }

      const paymentStatus = isFullyPaid ? 'completed' : 'partially completed';
      const statusColor = isFullyPaid ? 'success' : 'warning';
      if (reminder && reminder.staffId) {
        await Notification.create({
          recipient: reminder.staffId._id,
          recipientRole: 'staff',
          senderRole: 'system',
          title: `Payment ${paymentStatus.charAt(0).toUpperCase() + paymentStatus.slice(1)}`,
          message: `Payment ${paymentStatus} for contract ${contract.contractNumber}. Amount: ${payment.amount} ETB`,
          type: 'payment_completed',
          category: 'payment',
          priority: 'medium',
          relatedEntities: {
            paymentId: payment._id
          }
        });
      }
      const adminUsers = await User.find({ role: 'admin' });
      for (const admin of adminUsers) {
        await Notification.create({
          recipient: admin._id,
          recipientRole: 'admin',
          senderRole: 'system',
          title: `Payment ${paymentStatus.charAt(0).toUpperCase() + paymentStatus.slice(1)}`,
          message: `Customer ${paymentStatus} payment for contract ${contract.contractNumber}. Amount: ${payment.amount} ETB`,
          type: 'payment_completed',
          category: 'payment',
          priority: 'medium',
          relatedEntities: {
            paymentId: payment._id
          }
        });
      }
      const customer = await User.findById(payment.customerId);
      if (customer && customer.email) {
        const emailSubject = `Payment Confirmation - Contract ${contract.contractNumber}`;
        const emailBody = `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <h2 style="color: ${isFullyPaid ? '#059669' : '#f59e0b'};">Payment ${isFullyPaid ? 'Confirmed' : 'Received'}</h2>
            
            <p>Dear ${customer.fullName},</p>
            
            <p>We have successfully received your ${isFullyPaid ? 'payment' : 'partial payment'}. ${isFullyPaid ? 'Your contract is now fully paid and active.' : 'Please complete the remaining balance to activate your policy.'}</p>
            
            <div style="background: ${isFullyPaid ? '#ecfdf5' : '#fef3c7'}; padding: 20px; border-radius: 8px; margin: 20px 0;">
              <h3 style="margin-top: 0; color: ${isFullyPaid ? '#059669' : '#f59e0b'};">Payment Details</h3>
              <p><strong>Contract Number:</strong> ${contract.contractNumber}</p>
              <p><strong>Payment Amount:</strong> ${payment.amount.toLocaleString()} ETB</p>
              <p><strong>Payment Date:</strong> ${(payment.paymentDate || payment.paidAt || new Date()).toLocaleDateString()}</p>
              <p><strong>Transaction ID:</strong> ${payment.transactionId}</p>
              <p><strong>Payment Method:</strong> ${payment.paymentMethod.replace('_', ' ').toUpperCase()}</p>
              <p><strong>Status:</strong> ${isFullyPaid ? 'Fully Paid' : 'Partially Paid'}</p>
            </div>
            
            ${isFullyPaid 
              ? '<p>Your insurance policy is now active and you will receive your policy documents shortly.</p>'
              : '<p>Please complete the remaining balance to activate your insurance policy. You can make additional payments through your customer portal.</p>'
            }
            
            <p>Thank you for choosing VIMS Insurance.</p>
          </div>
        `;

        try {
          await EmailService.sendEmail(customer.email, emailSubject, emailBody);
        } catch (error) {
          console.error('Failed to send payment confirmation email:', error);
        }
      }
    } catch (error) {
      console.error('Error notifying payment completion:', error);
    }
  }
  static async getStaffPaymentReminders(staffId, filters = {}) {
    try {
      const query = { staffId };
      
      if (filters.status) {
        query.status = filters.status;
      }
      
      if (filters.overdue) {
        query.dueDate = { $lt: new Date() };
        query.status = { $nin: ['paid', 'cancelled'] };
      }

      const reminders = await PaymentReminder.find(query)
        .populate('contractId')
        .populate('customerId', 'fullName email phone')
        .sort({ createdAt: -1 })
        .limit(filters.limit || 50);

      return reminders;
    } catch (error) {
      console.error('Error getting staff payment reminders:', error);
      throw error;
    }
  }
  static async getCustomerPaymentReminders(customerId, filters = {}) {
    try {
      const query = { customerId };
      
      if (filters.status) {
        query.status = filters.status;
      }

      const reminders = await PaymentReminder.find(query)
        .populate('contractId')
        .populate('staffId', 'fullName email phone')
        .sort({ createdAt: -1 });

      return reminders;
    } catch (error) {
      console.error('Error getting customer payment reminders:', error);
      throw error;
    }
  }
  static async markReminderViewed(reminderId, customerId) {
    try {
      const reminder = await PaymentReminder.findOneAndUpdate(
        { _id: reminderId, customerId },
        { 
          status: 'viewed',
          viewedDate: new Date()
        },
        { new: true }
      );

      return reminder;
    } catch (error) {
      console.error('Error marking reminder as viewed:', error);
      throw error;
    }
  }
  static async getContractReminders(contractId) {
    try {
      const reminders = await PaymentReminder.find({ contractId })
        .populate('customerId', 'fullName email phone')
        .populate('staffId', 'fullName email phone')
        .sort({ createdAt: -1 });

      return reminders;
    } catch (error) {
      console.error('Error getting contract reminders:', error);
      throw error;
    }
  }
  static async hasActiveReminder(contractId) {
    try {
      const activeReminder = await PaymentReminder.findOne({
        contractId,
        status: { $nin: ['paid', 'cancelled'] }
      });

      return !!activeReminder;
    } catch (error) {
      console.error('Error checking active reminder:', error);
      throw error;
    }
  }
  static async sendOverdueReminders() {
    try {
      const overdueReminders = await PaymentReminder.find({
        dueDate: { $lt: new Date() },
        status: { $nin: ['paid', 'cancelled'] }
      }).populate('contractId').populate('customerId');

      for (const reminder of overdueReminders) {

        const followUpCount = await PaymentReminder.countDocuments();
        const followUpReminderNumber = `PR${String(followUpCount + 1).padStart(6, '0')}`;
        const followUpReminder = new PaymentReminder({
          contractId: reminder.contractId._id,
          customerId: reminder.customerId._id,
          staffId: reminder.staffId,
          reminderNumber: followUpReminderNumber,
          paymentAmount: reminder.paymentAmount,
          dueDate: reminder.dueDate,
          paymentMethods: reminder.paymentMethods,
          reminderType: 'follow_up',
          notes: 'Follow-up reminder for overdue payment',
          createdBy: reminder.staffId
        });

        await followUpReminder.save();
        await this.sendPaymentReminder(followUpReminder._id);
        await PaymentReminder.findByIdAndUpdate(reminder._id, {
          status: 'overdue'
        });
      }

      return overdueReminders.length;
    } catch (error) {
      console.error('Error sending overdue reminders:', error);
      throw error;
    }
  }
}

export { PaymentReminderService };