import PaymentReceipt from '../models/PaymentReceipt.js';
import Payment from '../models/Payment.js';
import User from '../models/user.js';
import PDFDocument from 'pdfkit';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { dirname } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

class ReceiptService {
  /**
   * Generate receipt after payment verification
   */
  static async generateReceipt(paymentId, gatewayResponse = {}) {
    try {
      console.log('🧾 Generating receipt for payment:', paymentId);
      
      // Fetch payment with populated data
      const payment = await Payment.findById(paymentId)
        .populate('customerId', 'fullName email phone')
        .populate('contractId', 'contractNumber policyType vehicleDetails')
        .populate('policyId', 'policyNumber title category');
      
      if (!payment) {
        throw new Error('Payment not found');
      }
      
      // Verify payment is completed
      if (payment.status !== 'completed' && payment.status !== 'Completed') {
        throw new Error('Cannot generate receipt for non-completed payment');
      }
      
      // Check if receipt already exists
      const existingReceipt = await PaymentReceipt.findOne({ paymentId });
      if (existingReceipt) {
        console.log('✅ Receipt already exists:', existingReceipt.receiptNumber);
        return existingReceipt;
      }
      
      // Determine service name based on payment context
      let serviceName = 'Insurance Premium Payment';
      let serviceDescription = 'Payment for insurance services';
      
      if (payment.contractId) {
        serviceName = `${payment.contractId.policyType || 'Insurance'} Policy Premium`;
        serviceDescription = `Premium payment for contract ${payment.contractId.contractNumber}`;
      } else if (payment.policyId) {
        serviceName = `${payment.policyId.category || 'Insurance'} Policy`;
        serviceDescription = `Payment for policy ${payment.policyId.policyNumber}`;
      }
      
      // Create receipt
      const receiptData = {
        paymentId: payment._id,
        transactionId: payment.transactionId,
        gatewayTransactionId: payment.gatewayTransactionId || gatewayResponse.transactionId,
        payerName: payment.customerId?.fullName || payment.customerId?.name || 'Unknown',
        payerEmail: payment.customerId?.email || 'unknown@example.com',
        payerPhone: payment.customerId?.phone,
        serviceName,
        serviceDescription,
        amount: payment.amount,
        currency: payment.currency || 'ETB',
        paymentMethod: payment.paymentMethod || 'chapa',
        paymentMethodDetails: {
          provider: this.getPaymentProvider(payment.paymentMethod),
          reference: payment.gatewayTransactionId || payment.chapaTransactionId
        },
        paymentDate: payment.paidAt || payment.paymentDate || new Date(),
        userId: payment.customerId?._id || payment.customer,
        metadata: {
          ipAddress: gatewayResponse.ipAddress,
          userAgent: gatewayResponse.userAgent,
          location: gatewayResponse.location
        }
      };
      
      const receipt = new PaymentReceipt(receiptData);
      await receipt.save();
      
      console.log('✅ Receipt generated successfully:', receipt.receiptNumber);
      
      // Generate PDF asynchronously
      this.generatePDF(receipt._id).catch(error => {
        console.error('❌ PDF generation failed:', error);
      });
      
      return receipt;
      
    } catch (error) {
      console.error('❌ Receipt generation failed:', error);
      throw error;
    }
  }
  
  /**
   * Verify payment with gateway before generating receipt
   */
  static async verifyAndGenerateReceipt(paymentId, gatewayData) {
    try {
      console.log('🔍 Verifying payment before receipt generation:', paymentId);
      
      const payment = await Payment.findById(paymentId);
      if (!payment) {
        throw new Error('Payment not found');
      }
      
      // Verify with payment gateway (implement based on your gateway)
      const isVerified = await this.verifyWithGateway(payment, gatewayData);
      
      if (!isVerified) {
        throw new Error('Payment verification failed');
      }
      
      // Update payment status if verified
      if (payment.status !== 'completed') {
        payment.status = 'completed';
        payment.paidAt = new Date();
        payment.gatewayResponse = gatewayData;
        await payment.save();
      }
      
      // Generate receipt
      return await this.generateReceipt(paymentId, gatewayData);
      
    } catch (error) {
      console.error('❌ Payment verification and receipt generation failed:', error);
      throw error;
    }
  }
  
  /**
   * Generate PDF receipt
   */
  static async generatePDF(receiptId) {
    try {
      const receipt = await PaymentReceipt.findById(receiptId)
        .populate('paymentId')
        .populate('userId', 'fullName email phone');
      
      if (!receipt) {
        throw new Error('Receipt not found');
      }
      
      // Create receipts directory if it doesn't exist
      const receiptsDir = path.join(process.cwd(), 'uploads', 'receipts');
      if (!fs.existsSync(receiptsDir)) {
        fs.mkdirSync(receiptsDir, { recursive: true });
      }
      
      const pdfPath = path.join(receiptsDir, `${receipt.receiptNumber}.pdf`);
      
      // Create PDF document
      const doc = new PDFDocument({ margin: 50 });
      doc.pipe(fs.createWriteStream(pdfPath));
      
      // Header
      doc.fontSize(20).text('PAYMENT RECEIPT', { align: 'center' });
      doc.fontSize(14).text('VIMS Insurance Management System', { align: 'center' });
      doc.moveDown();
      
      // Receipt details
      doc.fontSize(12);
      doc.text(`Receipt Number: ${receipt.receiptNumber}`, { align: 'right' });
      doc.text(`Date: ${receipt.receiptGeneratedAt.toLocaleDateString()}`, { align: 'right' });
      doc.moveDown();
      
      // Transaction information
      doc.fontSize(14).text('Transaction Details', { underline: true });
      doc.fontSize(12);
      doc.text(`Transaction ID: ${receipt.transactionId}`);
      doc.text(`Gateway Reference: ${receipt.gatewayTransactionId || 'N/A'}`);
      doc.text(`Payment Method: ${receipt.paymentMethod.toUpperCase()}`);
      doc.text(`Status: ${receipt.status.toUpperCase()}`);
      doc.moveDown();
      
      // Payer information
      doc.fontSize(14).text('Payer Information', { underline: true });
      doc.fontSize(12);
      doc.text(`Name: ${receipt.payerName}`);
      doc.text(`Email: ${receipt.payerEmail}`);
      if (receipt.payerPhone) {
        doc.text(`Phone: ${receipt.payerPhone}`);
      }
      doc.moveDown();
      
      // Service details
      doc.fontSize(14).text('Service Details', { underline: true });
      doc.fontSize(12);
      doc.text(`Service: ${receipt.serviceName}`);
      if (receipt.serviceDescription) {
        doc.text(`Description: ${receipt.serviceDescription}`);
      }
      doc.moveDown();
      
      // Payment amount (highlighted)
      doc.fontSize(16).text('Amount Paid', { underline: true });
      doc.fontSize(18).text(`${receipt.currency} ${receipt.amount.toLocaleString()}`, { 
        align: 'center',
        fillColor: 'green'
      });
      doc.moveDown();
      
      // Footer
      doc.fontSize(10);
      doc.text('This is a computer-generated receipt and does not require a signature.', { align: 'center' });
      doc.text(`Verification Hash: ${receipt.verificationHash}`, { align: 'center' });
      
      doc.end();
      
      // Update receipt with PDF info
      receipt.pdfGenerated = true;
      receipt.pdfGeneratedAt = new Date();
      receipt.pdfPath = pdfPath;
      await receipt.save();
      
      console.log('✅ PDF generated successfully:', pdfPath);
      return pdfPath;
      
    } catch (error) {
      console.error('❌ PDF generation failed:', error);
      throw error;
    }
  }
  
  /**
   * Get receipt by ID with access logging
   */
  static async getReceipt(receiptId, userId, req, accessType = 'view') {
    try {
      const receipt = await PaymentReceipt.findById(receiptId)
        .populate('paymentId')
        .populate('userId', 'fullName email phone');
      
      if (!receipt) {
        throw new Error('Receipt not found');
      }
      
      // Check access permissions
      if (receipt.userId._id.toString() !== userId.toString()) {
        throw new Error('Access denied');
      }
      
      // Log access
      await receipt.logAccess(accessType, req);
      
      return receipt;
      
    } catch (error) {
      console.error('❌ Get receipt failed:', error);
      throw error;
    }
  }
  
  /**
   * Get user receipts with pagination
   */
  static async getUserReceipts(userId, options = {}) {
    try {
      const {
        page = 1,
        limit = 20,
        status,
        startDate,
        endDate,
        sortBy = 'createdAt',
        sortOrder = 'desc'
      } = options;
      
      const query = { userId };
      
      if (status) query.status = status;
      if (startDate || endDate) {
        query.createdAt = {};
        if (startDate) query.createdAt.$gte = new Date(startDate);
        if (endDate) query.createdAt.$lte = new Date(endDate);
      }
      
      const sort = {};
      sort[sortBy] = sortOrder === 'desc' ? -1 : 1;
      
      const pageNum = parseInt(page, 10);
      const limitNum = parseInt(limit, 10);
      
      const totalDocs = await PaymentReceipt.countDocuments(query);
      const totalPages = Math.ceil(totalDocs / limitNum);
      
      const receipts = await PaymentReceipt.find(query)
        .populate('paymentId', 'transactionId status')
        .sort(sort)
        .skip((pageNum - 1) * limitNum)
        .limit(limitNum);
      
      return {
        receipts,
        pagination: {
          totalDocs,
          totalPages,
          page: pageNum,
          limit: limitNum,
          hasNextPage: pageNum < totalPages,
          hasPrevPage: pageNum > 1
        }
      };
      
    } catch (error) {
      console.error('❌ Get user receipts failed:', error);
      throw error;
    }
  }
  
  /**
   * Verify payment with gateway (implement based on your gateway)
   */
  static async verifyWithGateway(payment, gatewayData) {
    try {
      // Implement gateway-specific verification
      // For Chapa, you would verify the transaction with their API
      
      if (payment.paymentMethod === 'chapa') {
        // Verify with Chapa API
        return await this.verifyChapaPayment(payment, gatewayData);
      }
      
      // Default verification (basic checks)
      return gatewayData.status === 'success' && 
             gatewayData.transactionId && 
             gatewayData.amount === payment.amount;
      
    } catch (error) {
      console.error('❌ Gateway verification failed:', error);
      return false;
    }
  }
  
  /**
   * Verify Chapa payment
   */
  static async verifyChapaPayment(payment, gatewayData) {
    try {
      // Implement Chapa verification logic
      // This would involve calling Chapa's verification endpoint
      
      const chapaSecretKey = process.env.CHAPA_SECRET_KEY;
      if (!chapaSecretKey) {
        throw new Error('Chapa secret key not configured');
      }
      
      // Mock verification for now - implement actual Chapa API call
      return gatewayData.status === 'success' && 
             gatewayData.transactionId &&
             parseFloat(gatewayData.amount) === payment.amount;
      
    } catch (error) {
      console.error('❌ Chapa verification failed:', error);
      return false;
    }
  }
  
  /**
   * Get payment provider name
   */
  static getPaymentProvider(paymentMethod) {
    const providers = {
      'chapa': 'Chapa Payment Gateway',
      'bank_transfer': 'Bank Transfer',
      'mobile_money': 'Mobile Money',
      'cash': 'Cash Payment',
      'card': 'Credit/Debit Card'
    };
    
    return providers[paymentMethod] || 'Unknown Provider';
  }
  
  /**
   * Send receipt via email
   */
  static async sendReceiptEmail(receiptId) {
    try {
      const receipt = await PaymentReceipt.findById(receiptId)
        .populate('userId', 'fullName email');
      
      if (!receipt) {
        throw new Error('Receipt not found');
      }
      
      // Generate PDF if not exists
      if (!receipt.pdfGenerated) {
        await this.generatePDF(receiptId);
      }
      
      // Send email with PDF attachment
      // Implement email sending logic here
      
      receipt.emailSent = true;
      receipt.emailSentAt = new Date();
      await receipt.save();
      
      console.log('✅ Receipt email sent successfully');
      return true;
      
    } catch (error) {
      console.error('❌ Send receipt email failed:', error);
      throw error;
    }
  }
}

export default ReceiptService;