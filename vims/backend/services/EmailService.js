import nodemailer from 'nodemailer';
import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

class EmailService {
  constructor() {
    this.transporter = null;
    this.initializeTransporter();
  }
  async initializeTransporter() {
    try {
      // Check if required environment variables are set
      if (!process.env.EMAIL_USER || !process.env.EMAIL_PASS) {
        console.error('❌ Email service initialization failed: EMAIL_USER or EMAIL_PASS not configured');
        this.transporter = null;
        return;
      }

      this.transporter = nodemailer.createTransport({
        host: process.env.EMAIL_HOST || 'smtp.gmail.com',
        port: parseInt(process.env.EMAIL_PORT) || 587,
        secure: false,
        auth: {
          user: process.env.EMAIL_USER,
          pass: process.env.EMAIL_PASS
        },
        tls: {
          rejectUnauthorized: false
        }
      });
      
      await this.transporter.verify();
      console.log('✅ Email service initialized successfully');
    } catch (error) {
      console.error('❌ Email service initialization failed:', error.message);
      console.error('📧 Emails will be logged to console instead of being sent');
      console.error('💡 To fix this, update your Gmail App Password in the .env file');
      this.transporter = null;
    }
  }
  async getEmailTemplate(templateName) {
    try {
      const templatePath = path.join(__dirname, '../templates/emails', `${templateName}.html`);
      const template = await fs.readFile(templatePath, 'utf-8');
      return template;
    } catch (error) {
      console.error(`Email template ${templateName} not found:`, error);
      return this.getDefaultTemplate();
    }
  }
  getDefaultTemplate() {
    return `
    <!DOCTYPE html>
    <html>
    <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>{{subject}}</title>
        <style>
            body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
            .container { max-width: 600px; margin: 0 auto; padding: 20px; }
            .header { background: #2563eb; color: white; padding: 20px; text-align: center; }
            .content { padding: 30px 20px; background: #f9fafb; }
            .footer { padding: 20px; text-align: center; font-size: 12px; color: #666; }
            .button { display: inline-block; padding: 12px 24px; background: #2563eb; color: white; text-decoration: none; border-radius: 5px; margin: 10px 0; }
            .alert { padding: 15px; margin: 20px 0; border-radius: 5px; }
            .alert-info { background: #dbeafe; border-left: 4px solid #2563eb; }
            .alert-success { background: #dcfce7; border-left: 4px solid #16a34a; }
            .alert-warning { background: #fef3c7; border-left: 4px solid #d97706; }
            .alert-danger { background: #fee2e2; border-left: 4px solid #dc2626; }
        </style>
    </head>
    <body>
        <div class="container">
            <div class="header">
                <h1>🚗 VIMS - Vehicle Insurance Management</h1>
            </div>
            <div class="content">
                <h2>{{title}}</h2>
                <p>Dear {{recipientName}},</p>
                <div class="{{alertClass}}">
                    {{message}}
                </div>
                {{actionButtons}}
                <p>If you have any questions, please don't hesitate to contact our support team.</p>
            </div>
            <div class="footer">
                <p>&copy; 2024 VIMS. All rights reserved.</p>
                <p>This is an automated message. Please do not reply to this email.</p>
            </div>
        </div>
    </body>
    </html>
    `;
  }
  replaceTemplateVariables(template, variables) {
    let result = template;
    
    Object.keys(variables).forEach(key => {
      const regex = new RegExp(`{{${key}}}`, 'g');
      result = result.replace(regex, variables[key] || '');
    });

    return result;
  }
  getAlertClass(type, priority) {
    const typeMapping = {
      'policy_created': 'alert alert-success',
      'policy_expired': 'alert alert-warning',
      'claim_approved': 'alert alert-success',
      'claim_rejected': 'alert alert-danger',
      'payment_due': 'alert alert-warning',
      'payment_completed': 'alert alert-success',
      'user_approved': 'alert alert-success',
      'document_required': 'alert alert-info',
      'system_maintenance': 'alert alert-info'
    };

    if (priority === 'urgent') return 'alert alert-danger';
    return typeMapping[type] || 'alert alert-info';
  }
  generateActionButtons(actions = []) {
    if (!actions.length) return '';

    const buttons = actions.map(action => {
      const buttonClass = action.style === 'primary' ? 'button' : `button button-${action.style}`;
      return `<a href="${action.url}" class="${buttonClass}">${action.label}</a>`;
    }).join(' ');

    return `<div style="text-align: center; margin: 20px 0;">${buttons}</div>`;
  }
  async sendNotificationEmail(emailData) {
    if (!this.transporter) {
      console.warn('⚠️ Email service not initialized. Logging email payload instead of sending.');
      console.log('📧 Email payload:', {
        to: emailData.to,
        subject: emailData.subject,
        message: emailData.message,
        templateName: emailData.templateName || 'notification',
        recipientName: emailData.recipientName || 'User',
        actions: emailData.actions || []
      });
      return {
        success: true,
        message: 'Email payload logged because transport is not configured',
        recipient: emailData.to,
        fallback: true
      };
    }

    try {
      const {
        to,
        subject,
        message,
        type,
        priority = 'medium',
        actions = [],
        recipientName = 'User',
        templateName = 'notification'
      } = emailData;
      const template = await this.getEmailTemplate(templateName);
      const variables = {
        subject,
        title: subject,
        recipientName,
        message,
        alertClass: this.getAlertClass(type, priority),
        actionButtons: this.generateActionButtons(actions)
      };
      const htmlContent = this.replaceTemplateVariables(template, variables);
      const mailOptions = {
        from: process.env.EMAIL_FROM || `"VIMS System" <${process.env.EMAIL_USER}>`,
        to,
        subject,
        html: htmlContent,
        text: message
      };
      const result = await this.transporter.sendMail(mailOptions);
      
      console.log(`✅ Email sent to ${to}: ${result.messageId}`);
      return {
        success: true,
        messageId: result.messageId,
        recipient: to
      };
    } catch (error) {
      console.error('❌ Email sending failed:', error);
      throw error;
    }
  }
  async sendWelcomeEmail(userData) {
    const emailData = {
      to: userData.email,
      subject: 'Welcome to VIMS - Vehicle Insurance Management System',
      message: `Welcome to VIMS! Your account has been created successfully. You can now manage your vehicle insurance policies, submit claims, and track payments all in one place.`,
      type: 'user_approved',
      recipientName: userData.fullName,
      actions: [
        {
          label: 'Login to Dashboard',
          url: `${process.env.FRONTEND_URL}/login`,
          style: 'primary'
        }
      ],
      templateName: 'welcome'
    };

    return this.sendNotificationEmail(emailData);
  }
  async sendPasswordResetEmail(userData, resetToken) {
    const resetUrl = `${process.env.FRONTEND_URL}/reset-password?token=${resetToken}`;
    
    const emailData = {
      to: userData.email,
      subject: 'Password Reset Request - VIMS',
      message: `You have requested to reset your password. Click the button below to set a new password. This link will expire in 1 hour.`,
      type: 'security_alert',
      priority: 'high',
      recipientName: userData.fullName,
      actions: [
        {
          label: 'Reset Password',
          url: resetUrl,
          style: 'primary'
        }
      ],
      templateName: 'password-reset'
    };

    return this.sendNotificationEmail(emailData);
  }
  async sendEmailVerification(userData, verificationToken) {
    const verificationUrl = `${process.env.FRONTEND_URL}/verify-email?token=${verificationToken}`;
    
    const emailData = {
      to: userData.email,
      subject: 'Verify Your Email - VIMS',
      message: `Please verify your email address to complete your account setup. Click the button below to verify your email.`,
      type: 'user_registration',
      recipientName: userData.fullName,
      actions: [
        {
          label: 'Verify Email',
          url: verificationUrl,
          style: 'primary'
        }
      ],
      templateName: 'email-verification'
    };

    return this.sendNotificationEmail(emailData);
  }
  async sendPolicyDocumentEmail(userData, policyData, documentPath) {
    const emailData = {
      to: userData.email,
      subject: `Policy Document - ${policyData.policyNumber}`,
      message: `Please find attached your policy document for policy number ${policyData.policyNumber}.`,
      type: 'policy_created',
      recipientName: userData.fullName,
      templateName: 'policy-document'
    };
    const mailOptions = {
      ...emailData,
      attachments: [
        {
          filename: `Policy-${policyData.policyNumber}.pdf`,
          path: documentPath
        }
      ]
    };

    return this.sendNotificationEmail(mailOptions);
  }
  async sendClaimUpdateEmail(userData, claimData) {
    const statusMessages = {
      'submitted': 'Your claim has been submitted successfully and is under review.',
      'under_review': 'Your claim is currently being reviewed by our team.',
      'approved': `Great news! Your claim has been approved for ${claimData.approvedAmount}.`,
      'rejected': 'Your claim has been reviewed and requires additional information.',
      'paid': `Your claim payment of ${claimData.approvedAmount} has been processed.`
    };

    const emailData = {
      to: userData.email,
      subject: `Claim Update - ${claimData.claimNumber}`,
      message: statusMessages[claimData.status] || 'Your claim status has been updated.',
      type: `claim_${claimData.status}`,
      recipientName: userData.fullName,
      actions: [
        {
          label: 'View Claim Details',
          url: `${process.env.FRONTEND_URL}/claims/${claimData._id}`,
          style: 'primary'
        }
      ],
      templateName: 'claim-update'
    };

    return this.sendNotificationEmail(emailData);
  }
  async sendPaymentReminderEmail(userData, paymentData) {
    const emailData = {
      to: userData.email,
      subject: `Payment Reminder - ${paymentData.amount} Due`,
      message: `This is a reminder that your payment of ${paymentData.amount} is due on ${paymentData.dueDate}. Please make your payment to avoid any service interruption.`,
      type: 'payment_due',
      priority: 'high',
      recipientName: userData.fullName,
      actions: [
        {
          label: 'Pay Now',
          url: `${process.env.FRONTEND_URL}/payments/${paymentData._id}`,
          style: 'primary'
        }
      ],
      templateName: 'payment-reminder'
    };

    return this.sendNotificationEmail(emailData);
  }
  async sendBulkEmails(emailList) {
    if (!this.transporter) {
      throw new Error('Email service not initialized');
    }

    const results = [];
    const batchSize = 10;

    for (let i = 0; i < emailList.length; i += batchSize) {
      const batch = emailList.slice(i, i + batchSize);
      
      const batchPromises = batch.map(async (emailData) => {
        try {
          const result = await this.sendNotificationEmail(emailData);
          return { success: true, ...result };
        } catch (error) {
          return { 
            success: false, 
            error: error.message, 
            recipient: emailData.to 
          };
        }
      });

      const batchResults = await Promise.allSettled(batchPromises);
      results.push(...batchResults.map(result => result.value || result.reason));
      if (i + batchSize < emailList.length) {
        await new Promise(resolve => setTimeout(resolve, 1000));
      }
    }

    return results;
  }
  async testEmailConfiguration() {
    try {
      if (!this.transporter) {
        throw new Error('Email service not initialized');
      }

      await this.transporter.verify();
      const testResult = await this.sendNotificationEmail({
        to: process.env.EMAIL_USER,
        subject: 'VIMS Email Service Test',
        message: 'This is a test email to verify the email service configuration.',
        type: 'system_maintenance',
        recipientName: 'Administrator'
      });

      return {
        success: true,
        message: 'Email service is working correctly',
        testResult
      };
    } catch (error) {
      return {
        success: false,
        message: 'Email service test failed',
        error: error.message
      };
    }
  }
  
  // Backward compatibility method
  async sendEmail(to, subject, htmlContent, options = {}) {
    if (!this.transporter) {
      console.log('\n🚨 ===============================================');
      console.log('📧 [EMAIL LOG] Email service not configured!');
      console.log('💡 Update your Gmail App Password in .env file');
      console.log('===============================================');
      console.log(`📧 [EMAIL LOG] Password Reset Email:`);
      console.log(`To: ${to}`);
      console.log(`From: ${process.env.EMAIL_FROM || `"VIMS System" <${process.env.EMAIL_USER}>`}`);
      
      // Extract reset link from HTML content
      const resetLinkMatch = htmlContent.match(/href="([^"]*reset-password[^"]*)"/);
      if (resetLinkMatch) {
        console.log(`Frontend Reset Link: ${resetLinkMatch[1]}`);
        const token = resetLinkMatch[1].match(/reset-password\/([^?]*)/)?.[1];
        if (token) {
          console.log(`Backend Reset Link: ${process.env.BACKEND_URL || 'http://localhost:5000'}/api/auth/reset-password?token=${token}`);
        }
      }
      
      console.log('===============================================\n');
      return { success: true, messageId: 'console-log' };
    }

    try {
      const mailOptions = {
        from: process.env.EMAIL_FROM || `"VIMS System" <${process.env.EMAIL_USER}>`,
        to,
        subject,
        html: htmlContent,
        ...options
      };

      const result = await this.transporter.sendMail(mailOptions);
      console.log(`✅ Email sent to ${to}: ${result.messageId}`);
      return {
        success: true,
        messageId: result.messageId,
        recipient: to
      };
    } catch (error) {
      console.error('❌ Email sending failed:', error);
      throw error;
    }
  }

  // Backward compatibility method for password reset
  async sendPasswordResetEmail(userData, resetToken) {
    const resetUrl = `${process.env.FRONTEND_URL}/reset-password/${resetToken}?email=${encodeURIComponent(userData.email)}`;
    
    const subject = 'Password Reset Request - VIMS';
    const htmlContent = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <title>Password Reset</title>
        <style>
          body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
          .container { max-width: 600px; margin: 0 auto; padding: 20px; }
          .header { background: #2563eb; color: white; padding: 20px; text-align: center; }
          .content { padding: 30px 20px; background: #f9fafb; }
          .footer { padding: 20px; text-align: center; font-size: 12px; color: #666; }
          .button { display: inline-block; padding: 12px 24px; background: #2563eb; color: white; text-decoration: none; border-radius: 5px; margin: 10px 0; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>🚗 VIMS - Password Reset</h1>
          </div>
          <div class="content">
            <h2>Password Reset Request</h2>
            <p>Dear ${userData.fullName || userData.name || 'User'},</p>
            <p>You have requested to reset your password for your VIMS account.</p>
            <p>Click the button below to reset your password:</p>
            <div style="text-align: center; margin: 20px 0;">
              <a href="${resetUrl}" class="button">Reset Password</a>
            </div>
            <p><strong>Important:</strong> This link will expire in 1 hour for security reasons.</p>
            <p>If you did not request this password reset, please ignore this email.</p>
          </div>
          <div class="footer">
            <p>&copy; 2024 VIMS. All rights reserved.</p>
            <p>This is an automated message. Please do not reply to this email.</p>
          </div>
        </div>
      </body>
      </html>
    `;

    return this.sendEmail(userData.email, subject, htmlContent);
  }
}
const emailService = new EmailService();

export default emailService;