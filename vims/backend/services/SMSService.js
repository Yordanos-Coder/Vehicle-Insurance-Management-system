import axios from 'axios';
import logger from '../config/logger.js';

class SMSService {
  constructor() {
    this.apiUrl = process.env.SMS_API_URL || 'https://api.sms-provider.com';
    this.apiKey = process.env.SMS_API_KEY;
    this.sender = process.env.SMS_SENDER_ID || 'VIMS';
    this.enabled = process.env.SMS_ENABLED === 'true';
  }
  async sendNotificationSMS(smsData) {
    if (!this.enabled) {
      logger.info('SMS service disabled, skipping SMS send');
      return { success: false, reason: 'SMS service disabled' };
    }

    if (!this.apiKey) {
      throw new Error('SMS API key not configured');
    }

    try {
      const { to, message, type } = smsData;
      const formattedPhone = this.formatPhoneNumber(to);
      const payload = {
        to: formattedPhone,
        message: this.truncateMessage(message),
        sender: this.sender,
        type: 'notification'
      };
      const response = await axios.post(`${this.apiUrl}/send`, payload, {
        headers: {
          'Authorization': `Bearer ${this.apiKey}`,
          'Content-Type': 'application/json'
        },
        timeout: 10000
      });

      logger.info('SMS sent successfully', {
        to: formattedPhone,
        messageId: response.data.messageId,
        type
      });

      return {
        success: true,
        messageId: response.data.messageId,
        recipient: formattedPhone,
        cost: response.data.cost || 0
      };
    } catch (error) {
      logger.error('SMS sending failed', {
        error: error.message,
        to: smsData.to,
        type: smsData.type
      });
      throw error;
    }
  }
  async sendOTP(phoneNumber, otp) {
    const message = `Your VIMS verification code is: ${otp}. This code will expire in 10 minutes. Do not share this code with anyone.`;
    
    return this.sendNotificationSMS({
      to: phoneNumber,
      message,
      type: 'otp'
    });
  }
  async sendPaymentReminder(phoneNumber, amount, dueDate) {
    const message = `VIMS Reminder: Your payment of ETB ${amount} is due on ${dueDate}. Pay now to avoid service interruption.`;
    
    return this.sendNotificationSMS({
      to: phoneNumber,
      message,
      type: 'payment_reminder'
    });
  }
  async sendClaimUpdate(phoneNumber, claimNumber, status) {
    const statusMessages = {
      'approved': `Good news! Your claim ${claimNumber} has been approved.`,
      'rejected': `Your claim ${claimNumber} needs additional review. Please check your account.`,
      'paid': `Your claim ${claimNumber} payment has been processed.`
    };

    const message = statusMessages[status] || `Your claim ${claimNumber} status has been updated.`;
    
    return this.sendNotificationSMS({
      to: phoneNumber,
      message,
      type: 'claim_update'
    });
  }
  async sendPolicyExpiry(phoneNumber, policyNumber, expiryDate) {
    const message = `VIMS Alert: Your policy ${policyNumber} expires on ${expiryDate}. Renew now to maintain coverage.`;
    
    return this.sendNotificationSMS({
      to: phoneNumber,
      message,
      type: 'policy_expiry'
    });
  }
  formatPhoneNumber(phoneNumber) {

    let cleaned = phoneNumber.replace(/\D/g, '');
    if (cleaned.startsWith('0')) {
      cleaned = '251' + cleaned.substring(1);
    } else if (!cleaned.startsWith('251')) {
      cleaned = '251' + cleaned;
    }
    
    return '+' + cleaned;
  }
  truncateMessage(message, maxLength = 160) {
    if (message.length <= maxLength) {
      return message;
    }
    
    return message.substring(0, maxLength - 3) + '...';
  }
  async getDeliveryStatus(messageId) {
    if (!this.enabled || !this.apiKey) {
      return { status: 'unknown' };
    }

    try {
      const response = await axios.get(`${this.apiUrl}/status/${messageId}`, {
        headers: {
          'Authorization': `Bearer ${this.apiKey}`
        },
        timeout: 5000
      });

      return {
        status: response.data.status,
        deliveredAt: response.data.deliveredAt,
        errorMessage: response.data.errorMessage
      };
    } catch (error) {
      logger.error('Failed to get SMS delivery status', {
        messageId,
        error: error.message
      });
      return { status: 'unknown', error: error.message };
    }
  }
  async sendBulkSMS(recipients) {
    if (!this.enabled) {
      return { success: false, reason: 'SMS service disabled' };
    }

    const results = [];
    const batchSize = 100;

    for (let i = 0; i < recipients.length; i += batchSize) {
      const batch = recipients.slice(i, i + batchSize);
      
      const batchPromises = batch.map(async (recipient) => {
        try {
          const result = await this.sendNotificationSMS(recipient);
          return { success: true, ...result, recipient: recipient.to };
        } catch (error) {
          return { 
            success: false, 
            error: error.message, 
            recipient: recipient.to 
          };
        }
      });

      const batchResults = await Promise.allSettled(batchPromises);
      results.push(...batchResults.map(result => result.value || result.reason));
      if (i + batchSize < recipients.length) {
        await new Promise(resolve => setTimeout(resolve, 1000));
      }
    }

    return {
      success: true,
      totalSent: results.filter(r => r.success).length,
      totalFailed: results.filter(r => !r.success).length,
      results
    };
  }
  async checkBalance() {
    if (!this.enabled || !this.apiKey) {
      return { balance: 0, currency: 'ETB' };
    }

    try {
      const response = await axios.get(`${this.apiUrl}/balance`, {
        headers: {
          'Authorization': `Bearer ${this.apiKey}`
        },
        timeout: 5000
      });

      return {
        balance: response.data.balance,
        currency: response.data.currency || 'ETB'
      };
    } catch (error) {
      logger.error('Failed to check SMS balance', { error: error.message });
      return { balance: 0, currency: 'ETB', error: error.message };
    }
  }
  async testConfiguration() {
    try {
      if (!this.enabled) {
        return {
          success: false,
          message: 'SMS service is disabled'
        };
      }

      if (!this.apiKey) {
        return {
          success: false,
          message: 'SMS API key not configured'
        };
      }
      const testResult = await axios.post(`${this.apiUrl}/test`, {
        sender: this.sender
      }, {
        headers: {
          'Authorization': `Bearer ${this.apiKey}`
        },
        timeout: 5000
      });

      return {
        success: true,
        message: 'SMS service configuration is valid',
        provider: testResult.data.provider || 'Unknown'
      };
    } catch (error) {
      return {
        success: false,
        message: 'SMS service test failed',
        error: error.message
      };
    }
  }
  async getStatistics(startDate, endDate) {
    if (!this.enabled || !this.apiKey) {
      return { totalSent: 0, totalCost: 0, deliveryRate: 0 };
    }

    try {
      const response = await axios.get(`${this.apiUrl}/statistics`, {
        params: {
          startDate: startDate.toISOString(),
          endDate: endDate.toISOString()
        },
        headers: {
          'Authorization': `Bearer ${this.apiKey}`
        },
        timeout: 10000
      });

      return {
        totalSent: response.data.totalSent || 0,
        totalDelivered: response.data.totalDelivered || 0,
        totalFailed: response.data.totalFailed || 0,
        totalCost: response.data.totalCost || 0,
        deliveryRate: response.data.deliveryRate || 0,
        currency: response.data.currency || 'ETB'
      };
    } catch (error) {
      logger.error('Failed to get SMS statistics', { error: error.message });
      return { 
        totalSent: 0, 
        totalCost: 0, 
        deliveryRate: 0, 
        error: error.message 
      };
    }
  }
}
const smsService = new SMSService();

export default smsService;