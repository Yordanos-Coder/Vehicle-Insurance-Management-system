import Contract from '../models/Contract.js';
import Payment from '../models/Payment.js';
import NotificationService from './NotificationService.js';
import EmailService from './EmailService.js';

class ContractWorkflowService {
  static validateContractData(contractData) {
      const required = [
        { path: 'policyType', label: 'Policy type' },
        { path: 'vehicleDetails.make', label: 'Vehicle make' },
        { path: 'vehicleDetails.model', label: 'Vehicle model' },
        { path: 'vehicleDetails.year', label: 'Vehicle year' },
        { path: 'vehicleDetails.plateNumber', label: 'Plate number' },
        { path: 'ownerDetails.fullName', label: 'Owner full name' },
        { path: 'ownerDetails.phone', label: 'Owner phone' },
        { path: 'ownerDetails.email', label: 'Owner email' },
        { path: 'coverageDetails.startDate', label: 'Coverage start date' },
        { path: 'coverageDetails.endDate', label: 'Coverage end date' },
        { path: 'premiumCalculation.vehicleValue', label: 'Vehicle value' },
        { path: 'premiumCalculation.annualPremiumPercentage', label: 'Annual premium percentage' },
        { path: 'premiumCalculation.annualPremiumAmount', label: 'Annual premium amount' }
      ];

      const errors = [];

      const getValue = (obj, path) => {
        const parts = path.split('.');
        let val = obj;
        for (const p of parts) {
          if (val && Object.prototype.hasOwnProperty.call(val, p)) {
            val = val[p];
          } else {
            return undefined;
          }
        }
        return val;
      };

      for (const req of required) {
        const val = getValue(contractData, req.path);
        if (val === undefined || val === null || (typeof val === 'string' && val.toString().trim() === '')) {
          errors.push(`${req.label} is required.`);
        }
      }

      // Year-specific validations
      const manuf = getValue(contractData, 'vehicleDetails.manufacturerYear');
      const purch = getValue(contractData, 'vehicleDetails.purchaseYear');
      const currentYear = new Date().getFullYear();
      if (manuf !== undefined && manuf !== null && manuf !== '') {
        const m = Number(manuf);
        if (isNaN(m) || m < 1900 || m > currentYear + 1) {
          errors.push('Manufacturer year must be a valid year (1900 - ' + (currentYear + 1) + ').');
        }
      }
      if (purch !== undefined && purch !== null && purch !== '') {
        const p = Number(purch);
        if (isNaN(p) || p < 1900 || p > currentYear) {
          errors.push('Purchase year must be a valid year (1900 - ' + currentYear + ').');
        }
      }

      // Cross-field: purchase year cannot be before manufacturer year
      if (manuf !== undefined && purch !== undefined && manuf !== '' && purch !== '') {
        const m = Number(manuf);
        const p = Number(purch);
        if (!isNaN(m) && !isNaN(p) && p < m) {
          errors.push('Purchase year cannot be earlier than manufacturer year.');
        }
      }

      return errors;
  }

  static async createContract(contractData, customerId) {
    try {
      const errors = this.validateContractData(contractData || {});
      if (errors.length) {
        throw new Error(`Contract validation failed: ${errors.join(' ')}`);
      }

      const contractNumber = `CON-${Date.now()}-${Math.floor(Math.random() * 1000).toString().padStart(3, '0')}`;
      
      const contract = new Contract({
        ...contractData,
        contractNumber,
        customerId,
        status: 'draft',
        workflow: {
          createdAt: new Date(),
          createdBy: customerId
        }
      });
      
      await contract.save();
      await NotificationService.createNotification({
        userId: customerId,
        type: 'contract_created',
        title: 'Contract Created',
        message: 'Your insurance contract has been created. Please review and sign it.',
        data: { contractId: contract._id }
      });
      
      return contract;
    } catch (error) {
      throw new Error(`Failed to create contract: ${error.message}`);
    }
  }
  static async signContract(contractId, signatureData, customerId, ipAddress, userAgent) {
    try {
      const contract = await Contract.findById(contractId);
      if (!contract) throw new Error('Contract not found');
      
      if (contract.customerId.toString() !== customerId.toString()) {
        throw new Error('Unauthorized to sign this contract');
      }
      
      if (contract.status !== 'draft') {
        throw new Error('Contract cannot be signed in current status');
      }
      
      contract.digitalSignature = {
        signed: true,
        signedAt: new Date(),
        signatureData,
        ipAddress,
        userAgent
      };
      
      contract.status = 'pending_payment';
      contract.workflow.signedAt = new Date();
      
      await contract.save();
      await NotificationService.createNotification({
        userId: customerId,
        type: 'contract_signed',
        title: 'Contract Signed',
        message: 'Your contract has been signed. Please proceed with premium payment.',
        data: { contractId: contract._id }
      });
      
      return contract;
    } catch (error) {
      throw new Error(`Failed to sign contract: ${error.message}`);
    }
  }
  static async submitPayment(contractId, paymentData, customerId) {
    try {
      const contract = await Contract.findById(contractId);
      if (!contract) throw new Error('Contract not found');
      
      if (contract.customerId.toString() !== customerId.toString()) {
        throw new Error('Unauthorized to pay for this contract');
      }
      
      if (contract.status !== 'pending_payment') {
        throw new Error('Contract is not ready for payment');
      }
      const transactionId = `TXN-${Date.now()}-${Math.floor(Math.random() * 10000).toString().padStart(4, '0')}`;
      const chapaTransactionId = `CHAPA-${Date.now()}-${Math.floor(Math.random() * 10000).toString().padStart(4, '0')}`;
      const chapaReference = `REF-${Date.now()}-${Math.floor(Math.random() * 10000).toString().padStart(4, '0')}`;
      const payment = new Payment({
        ...paymentData,
        transactionId,
        chapaTransactionId,
        chapaReference,
        contractId,
        customerId,
        policyId: contract.policyId,
        amount: contract.premiumCalculation.annualPremiumAmount,
        paymentType: 'premium',
        status: 'pending_verification',
        workflow: {
          submittedAt: new Date()
        }
      });
      
      await payment.save();
      contract.status = 'paid';
      contract.workflow.paidAt = new Date();
      contract.paymentDetails.status = 'pending_verification';
      contract.paymentDetails.paymentId = payment._id;
      
      await contract.save();
      await NotificationService.createNotification({
        userId: customerId,
        type: 'payment_submitted',
        title: 'Payment Submitted',
        message: 'Your premium payment has been submitted and is pending verification.',
        data: { contractId: contract._id, paymentId: payment._id }
      });
      await this.notifyStaff('payment_pending_verification', {
        title: 'New Payment Pending Verification',
        message: `Payment for contract ${contract.contractNumber} requires verification.`,
        contractId: contract._id,
        paymentId: payment._id
      });
      
      return { contract, payment };
    } catch (error) {
      throw new Error(`Failed to submit payment: ${error.message}`);
    }
  }
  static async verifyPayment(contractId, paymentId, staffId, verificationNotes) {
    try {
      const contract = await Contract.findById(contractId);
      const payment = await Payment.findById(paymentId);
      
      if (!contract || !payment) throw new Error('Contract or payment not found');
      
      if (contract.status !== 'paid') {
        throw new Error('Contract is not in paid status');
      }
      payment.status = 'verified';
      payment.workflow.verifiedAt = new Date();
      payment.workflow.verifiedBy = staffId;
      payment.workflow.verificationNotes = verificationNotes;
      
      await payment.save();
      contract.status = 'verified';
      contract.workflow.verifiedAt = new Date();
      contract.workflow.verifiedBy = staffId;
      contract.paymentDetails.status = 'verified';
      contract.paymentDetails.verificationNotes = verificationNotes;
      
      await contract.save();
      await NotificationService.createNotification({
        userId: contract.customerId,
        type: 'payment_verified',
        title: 'Payment Verified',
        message: 'Your premium payment has been verified by our staff and sent for admin approval.',
        data: { contractId: contract._id }
      });
      await this.notifyAdmins('contract_pending_approval', {
        title: 'Contract Pending Approval',
        message: `Contract ${contract.contractNumber} has been verified and requires admin approval.`,
        contractId: contract._id
      });
      
      return contract;
    } catch (error) {
      throw new Error(`Failed to verify payment: ${error.message}`);
    }
  }
  static async approveContract(contractId, adminId, approvalNotes) {
    try {
      const contract = await Contract.findById(contractId);
      if (!contract) throw new Error('Contract not found');
      
      if (contract.status !== 'verified') {
        throw new Error('Contract is not ready for approval');
      }
      contract.status = 'approved';
      contract.workflow.approvedAt = new Date();
      contract.workflow.approvedBy = adminId;
      contract.paymentDetails.status = 'approved';
      contract.paymentDetails.approvalNotes = approvalNotes;
      contract.startDate = new Date();
      contract.endDate = new Date(Date.now() + 365 * 24 * 60 * 60 * 1000);
      
      await contract.save();
      const payment = await Payment.findById(contract.paymentDetails.paymentId);
      if (payment) {
        payment.status = 'approved';
        payment.workflow.approvedAt = new Date();
        payment.workflow.approvedBy = adminId;
        payment.workflow.approvalNotes = approvalNotes;
        await payment.save();
      }
      await NotificationService.createNotification({
        userId: contract.customerId,
        type: 'contract_approved',
        title: 'Contract Approved',
        message: 'Congratulations! Your insurance contract has been approved and is now active.',
        data: { contractId: contract._id }
      });
      await this.notifyStaff('contract_approved', {
        title: 'Contract Approved',
        message: `Contract ${contract.contractNumber} has been approved by admin.`,
        contractId: contract._id
      });
      
      return contract;
    } catch (error) {
      throw new Error(`Failed to approve contract: ${error.message}`);
    }
  }
  static async rejectContract(contractId, adminId, rejectionReason, rejectionDetails) {
    try {
      const contract = await Contract.findById(contractId);
      if (!contract) throw new Error('Contract not found');
      
      if (!['paid', 'verified'].includes(contract.status)) {
        throw new Error('Contract cannot be rejected in current status');
      }
      contract.status = 'rejected';
      contract.workflow.rejectedAt = new Date();
      contract.workflow.rejectedBy = adminId;
      contract.rejectionReason = {
        category: rejectionReason,
        details: rejectionDetails,
        rejectedBy: adminId,
        rejectedAt: new Date()
      };
      
      await contract.save();
      const payment = await Payment.findById(contract.paymentDetails.paymentId);
      if (payment) {
        payment.status = 'cancelled';
        await payment.save();
      }
      await NotificationService.createNotification({
        userId: contract.customerId,
        type: 'contract_rejected',
        title: 'Contract Rejected',
        message: `Your insurance contract has been rejected. Reason: ${rejectionDetails}`,
        data: { contractId: contract._id, reason: rejectionDetails }
      });
      await this.notifyStaff('contract_rejected', {
        title: 'Contract Rejected',
        message: `Contract ${contract.contractNumber} has been rejected by admin.`,
        contractId: contract._id
      });
      
      return contract;
    } catch (error) {
      throw new Error(`Failed to reject contract: ${error.message}`);
    }
  }
  static async getContractStatus(contractId) {
    try {
      const contract = await Contract.findById(contractId)
        .populate('customerId', 'fullName email')
        .populate('workflow.verifiedBy', 'fullName')
        .populate('workflow.approvedBy', 'fullName')
        .populate('paymentDetails.paymentId');
      
      if (!contract) throw new Error('Contract not found');
      
      return {
        contractId: contract._id,
        contractNumber: contract.contractNumber,
        status: contract.status,
        customer: contract.customerId,
        premiumAmount: contract.premiumCalculation.annualPremiumAmount,
        workflow: contract.workflow,
        digitalSignature: contract.digitalSignature,
        paymentDetails: contract.paymentDetails,
        rejectionReason: contract.rejectionReason
      };
    } catch (error) {
      throw new Error(`Failed to get contract status: ${error.message}`);
    }
  }
  static async notifyStaff(type, data) {
    try {

      const User = (await import('../models/user.js')).default;
      const staffUsers = await User.find({ role: 'staff', isActive: true });
      
      for (const staff of staffUsers) {
        await NotificationService.createNotification({
          userId: staff._id,
          type,
          title: data.title,
          message: data.message,
          data: { contractId: data.contractId, paymentId: data.paymentId }
        });
      }
    } catch (error) {
      console.error('Failed to notify staff:', error);
    }
  }
  
  static async notifyAdmins(type, data) {
    try {

      const User = (await import('../models/user.js')).default;
      const adminUsers = await User.find({ role: 'admin', isActive: true });
      
      for (const admin of adminUsers) {
        await NotificationService.createNotification({
          userId: admin._id,
          type,
          title: data.title,
          message: data.message,
          data: { contractId: data.contractId }
        });
      }
    } catch (error) {
      console.error('Failed to notify admins:', error);
    }
  }
}

export default ContractWorkflowService;