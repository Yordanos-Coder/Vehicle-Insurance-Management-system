import ReceiptService from '../services/ReceiptService.js';
import PaymentReceipt from '../models/PaymentReceipt.js';
import mongoose from 'mongoose';
import path from 'path';
import fs from 'fs';

/**
 * Generate receipt after payment verification
 */
export const generateReceipt = async (req, res) => {
  try {
    const { paymentId } = req.params;
    const gatewayData = req.body;
    
    console.log('🧾 Receipt generation request:', { paymentId, userId: req.user._id });
    
    if (!mongoose.Types.ObjectId.isValid(paymentId)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid payment ID'
      });
    }
    
    // Verify and generate receipt
    const receipt = await ReceiptService.verifyAndGenerateReceipt(paymentId, {
      ...gatewayData,
      ipAddress: req.ip,
      userAgent: req.get('User-Agent')
    });
    
    res.status(201).json({
      success: true,
      message: 'Receipt generated successfully',
      data: receipt
    });
    
  } catch (error) {
    console.error('❌ Generate receipt error:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Failed to generate receipt'
    });
  }
};

/**
 * Get receipt by ID
 */
export const getReceipt = async (req, res) => {
  try {
    const { receiptId } = req.params;
    
    console.log('🔍 Get receipt request:', { receiptId, userId: req.user._id });
    
    if (!mongoose.Types.ObjectId.isValid(receiptId)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid receipt ID'
      });
    }
    
    const receipt = await ReceiptService.getReceipt(
      receiptId, 
      req.user._id, 
      req, 
      'view'
    );
    
    res.json({
      success: true,
      data: receipt
    });
    
  } catch (error) {
    console.error('❌ Get receipt error:', error);
    
    if (error.message === 'Receipt not found') {
      return res.status(404).json({
        success: false,
        message: 'Receipt not found'
      });
    }
    
    if (error.message === 'Access denied') {
      return res.status(403).json({
        success: false,
        message: 'Access denied. You can only view your own receipts.'
      });
    }
    
    res.status(500).json({
      success: false,
      message: 'Failed to fetch receipt'
    });
  }
};

/**
 * Get user receipts with pagination
 */
export const getUserReceipts = async (req, res) => {
  try {
    const userId = req.user.role === 'customer' ? req.user._id : req.params.userId || req.user._id;
    const options = {
      page: parseInt(req.query.page) || 1,
      limit: parseInt(req.query.limit) || 20,
      status: req.query.status,
      startDate: req.query.startDate,
      endDate: req.query.endDate,
      sortBy: req.query.sortBy || 'createdAt',
      sortOrder: req.query.sortOrder || 'desc'
    };
    
    console.log('📋 Get user receipts request:', { userId, options });
    
    const result = await ReceiptService.getUserReceipts(userId, options);
    
    res.json({
      success: true,
      data: result
    });
    
  } catch (error) {
    console.error('❌ Get user receipts error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch receipts'
    });
  }
};

/**
 * Download receipt PDF
 */
export const downloadReceiptPDF = async (req, res) => {
  try {
    const { receiptId } = req.params;
    
    console.log('📥 Download PDF request:', { receiptId, userId: req.user._id });
    
    if (!mongoose.Types.ObjectId.isValid(receiptId)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid receipt ID'
      });
    }
    
    const receipt = await ReceiptService.getReceipt(
      receiptId, 
      req.user._id, 
      req, 
      'download'
    );
    
    // Generate PDF if not exists
    if (!receipt.pdfGenerated || !receipt.pdfPath || !fs.existsSync(receipt.pdfPath)) {
      console.log('📄 Generating PDF for receipt:', receiptId);
      await ReceiptService.generatePDF(receiptId);
      
      // Refresh receipt data
      const updatedReceipt = await PaymentReceipt.findById(receiptId);
      receipt.pdfPath = updatedReceipt.pdfPath;
    }
    
    // Check if PDF file exists
    if (!fs.existsSync(receipt.pdfPath)) {
      return res.status(404).json({
        success: false,
        message: 'PDF file not found'
      });
    }
    
    // Set headers for PDF download
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${receipt.receiptNumber}.pdf"`);
    
    // Stream the PDF file
    const fileStream = fs.createReadStream(receipt.pdfPath);
    fileStream.pipe(res);
    
  } catch (error) {
    console.error('❌ Download PDF error:', error);
    
    if (error.message === 'Receipt not found') {
      return res.status(404).json({
        success: false,
        message: 'Receipt not found'
      });
    }
    
    if (error.message === 'Access denied') {
      return res.status(403).json({
        success: false,
        message: 'Access denied'
      });
    }
    
    res.status(500).json({
      success: false,
      message: 'Failed to download PDF'
    });
  }
};

/**
 * Get receipt for printing (HTML format)
 */
export const getPrintableReceipt = async (req, res) => {
  try {
    const { receiptId } = req.params;
    
    console.log('🖨️ Printable receipt request:', { receiptId, userId: req.user._id });
    
    if (!mongoose.Types.ObjectId.isValid(receiptId)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid receipt ID'
      });
    }
    
    const receipt = await ReceiptService.getReceipt(
      receiptId, 
      req.user._id, 
      req, 
      'print'
    );
    
    // Generate HTML for printing
    const printableHTML = generatePrintableHTML(receipt);
    
    res.setHeader('Content-Type', 'text/html');
    res.send(printableHTML);
    
  } catch (error) {
    console.error('❌ Printable receipt error:', error);
    
    if (error.message === 'Receipt not found') {
      return res.status(404).json({
        success: false,
        message: 'Receipt not found'
      });
    }
    
    if (error.message === 'Access denied') {
      return res.status(403).json({
        success: false,
        message: 'Access denied'
      });
    }
    
    res.status(500).json({
      success: false,
      message: 'Failed to generate printable receipt'
    });
  }
};

/**
 * Send receipt via email
 */
export const emailReceipt = async (req, res) => {
  try {
    const { receiptId } = req.params;
    
    console.log('📧 Email receipt request:', { receiptId, userId: req.user._id });
    
    if (!mongoose.Types.ObjectId.isValid(receiptId)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid receipt ID'
      });
    }
    
    // Verify access first
    await ReceiptService.getReceipt(receiptId, req.user._id, req, 'email');
    
    // Send email
    await ReceiptService.sendReceiptEmail(receiptId);
    
    res.json({
      success: true,
      message: 'Receipt sent via email successfully'
    });
    
  } catch (error) {
    console.error('❌ Email receipt error:', error);
    
    if (error.message === 'Receipt not found') {
      return res.status(404).json({
        success: false,
        message: 'Receipt not found'
      });
    }
    
    if (error.message === 'Access denied') {
      return res.status(403).json({
        success: false,
        message: 'Access denied'
      });
    }
    
    res.status(500).json({
      success: false,
      message: 'Failed to send receipt via email'
    });
  }
};

/**
 * Verify receipt integrity
 */
export const verifyReceipt = async (req, res) => {
  try {
    const { receiptNumber } = req.params;
    
    console.log('🔍 Verify receipt request:', { receiptNumber });
    
    const receipt = await PaymentReceipt.findOne({ receiptNumber })
      .populate('paymentId')
      .populate('userId', 'fullName email');
    
    if (!receipt) {
      return res.status(404).json({
        success: false,
        message: 'Receipt not found'
      });
    }
    
    const isValid = receipt.verifyIntegrity();
    
    res.json({
      success: true,
      data: {
        receiptNumber: receipt.receiptNumber,
        isValid,
        transactionId: receipt.transactionId,
        amount: receipt.formattedAmount,
        payerName: receipt.payerName,
        paymentDate: receipt.paymentDate,
        status: receipt.status
      }
    });
    
  } catch (error) {
    console.error('❌ Verify receipt error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to verify receipt'
    });
  }
};

/**
 * Generate printable HTML
 */
function generatePrintableHTML(receipt) {
  return `
    <!DOCTYPE html>
    <html>
    <head>
      <title>Payment Receipt - ${receipt.receiptNumber}</title>
      <style>
        body { 
          font-family: Arial, sans-serif; 
          margin: 20px; 
          color: #333;
        }
        .header { 
          text-align: center; 
          border-bottom: 2px solid #333; 
          padding-bottom: 20px; 
          margin-bottom: 30px;
        }
        .header h1 { 
          margin: 0; 
          color: #2563eb; 
        }
        .section { 
          margin-bottom: 25px; 
        }
        .section h3 { 
          border-bottom: 1px solid #ccc; 
          padding-bottom: 5px; 
          color: #1f2937;
        }
        .detail-row { 
          display: flex; 
          justify-content: space-between; 
          margin-bottom: 8px; 
        }
        .detail-label { 
          font-weight: bold; 
          color: #6b7280;
        }
        .amount-highlight { 
          text-align: center; 
          background: #f0f9ff; 
          border: 2px solid #2563eb; 
          padding: 20px; 
          margin: 20px 0; 
          border-radius: 8px;
        }
        .amount-highlight .amount { 
          font-size: 2em; 
          font-weight: bold; 
          color: #2563eb; 
        }
        .footer { 
          text-align: center; 
          margin-top: 40px; 
          padding-top: 20px; 
          border-top: 1px solid #ccc; 
          font-size: 0.9em; 
          color: #6b7280;
        }
        @media print {
          body { margin: 0; }
          .no-print { display: none; }
        }
      </style>
    </head>
    <body>
      <div class="header">
        <h1>PAYMENT RECEIPT</h1>
        <p>VIMS Insurance Management System</p>
        <p>Receipt #: ${receipt.receiptNumber}</p>
      </div>
      
      <div class="section">
        <h3>Transaction Details</h3>
        <div class="detail-row">
          <span class="detail-label">Transaction ID:</span>
          <span>${receipt.transactionId}</span>
        </div>
        <div class="detail-row">
          <span class="detail-label">Gateway Reference:</span>
          <span>${receipt.gatewayTransactionId || 'N/A'}</span>
        </div>
        <div class="detail-row">
          <span class="detail-label">Payment Method:</span>
          <span>${receipt.paymentMethod.toUpperCase()}</span>
        </div>
        <div class="detail-row">
          <span class="detail-label">Payment Date:</span>
          <span>${receipt.paymentDate.toLocaleString()}</span>
        </div>
        <div class="detail-row">
          <span class="detail-label">Status:</span>
          <span>${receipt.status.toUpperCase()}</span>
        </div>
      </div>
      
      <div class="section">
        <h3>Payer Information</h3>
        <div class="detail-row">
          <span class="detail-label">Name:</span>
          <span>${receipt.payerName}</span>
        </div>
        <div class="detail-row">
          <span class="detail-label">Email:</span>
          <span>${receipt.payerEmail}</span>
        </div>
        ${receipt.payerPhone ? `
        <div class="detail-row">
          <span class="detail-label">Phone:</span>
          <span>${receipt.payerPhone}</span>
        </div>
        ` : ''}
      </div>
      
      <div class="section">
        <h3>Service Details</h3>
        <div class="detail-row">
          <span class="detail-label">Service:</span>
          <span>${receipt.serviceName}</span>
        </div>
        ${receipt.serviceDescription ? `
        <div class="detail-row">
          <span class="detail-label">Description:</span>
          <span>${receipt.serviceDescription}</span>
        </div>
        ` : ''}
      </div>
      
      <div class="amount-highlight">
        <div>AMOUNT PAID</div>
        <div class="amount">${receipt.currency} ${receipt.amount.toLocaleString()}</div>
      </div>
      
      <div class="footer">
        <p>This is a computer-generated receipt and does not require a signature.</p>
        <p>Generated on: ${new Date().toLocaleString()}</p>
        <p>Verification Hash: ${receipt.verificationHash}</p>
      </div>
      
      <script>
        // Auto-print when page loads
        window.onload = function() {
          window.print();
        };
      </script>
    </body>
    </html>
  `;
}

export default {
  generateReceipt,
  getReceipt,
  getUserReceipts,
  downloadReceiptPDF,
  getPrintableReceipt,
  emailReceipt,
  verifyReceipt
};