import AccidentReport from '../models/AccidentReport.js';
import Contract from '../models/Contract.js';
import CompensationPayment from '../models/CompensationPayment.js';
import mongoose from 'mongoose';

/**
 * Enterprise-grade Accident Payout Service
 * Handles accident compensation with contract validation and duplicate prevention
 */
class AccidentPayoutService {
  
  /**
   * Validate contract status before payout
   * @param {String} contractId - Contract MongoDB ObjectId
   * @returns {Object} - Validation result with contract details
   */
  async validateContractForPayout(contractId) {
    try {
      if (!contractId) {
        return {
          isValid: false,
          error: 'NO_CONTRACT',
          message: 'No contract linked to this accident. Please link a valid insurance contract before processing payout.'
        };
      }

      // Fetch contract with full details
      const contract = await Contract.findById(contractId)
        .populate('customerId', 'fullName email phone')
        .populate('policyId', 'title policyNumber coverageType');

      if (!contract) {
        return {
          isValid: false,
          error: 'CONTRACT_NOT_FOUND',
          message: 'Contract not found in the system. Please verify the contract ID.'
        };
      }

      // Check contract status
      const validStatuses = ['active', 'approved'];
      if (!validStatuses.includes(contract.status)) {
        const statusMessages = {
          'pending': 'Contract is PENDING approval. Payout cannot be processed until contract is approved.',
          'pending_payment': 'Contract is PENDING PAYMENT. Customer must complete payment before accident compensation can be processed.',
          'pending_review': 'Contract is under REVIEW. Payout cannot be processed until contract is approved.',
          'expired': 'Contract has EXPIRED. Payout cannot be processed for expired contracts. Customer must renew their insurance.',
          'cancelled': 'Contract has been CANCELLED. No payouts can be processed.',
          'rejected': 'Contract was REJECTED. Payout cannot be processed.',
          'suspended': 'Contract is SUSPENDED. Payout cannot be processed until contract is reactivated.'
        };

        return {
          isValid: false,
          error: 'INVALID_CONTRACT_STATUS',
          message: statusMessages[contract.status] || `Contract status is ${contract.status.toUpperCase()}. Only ACTIVE or APPROVED contracts are eligible for compensation.`,
          contractStatus: contract.status,
          contract: {
            id: contract._id,
            contractNumber: contract.contractNumber,
            status: contract.status,
            customer: contract.customerId
          }
        };
      }

      // Check contract dates
      const now = new Date();
      if (contract.coverageDetails?.endDate && new Date(contract.coverageDetails.endDate) < now) {
        return {
          isValid: false,
          error: 'CONTRACT_EXPIRED',
          message: `Contract coverage ended on ${new Date(contract.coverageDetails.endDate).toLocaleDateString()}. Payout cannot be processed for expired coverage.`,
          contractStatus: 'expired',
          contract: {
            id: contract._id,
            contractNumber: contract.contractNumber,
            endDate: contract.coverageDetails.endDate
          }
        };
      }

      // All validations passed
      return {
        isValid: true,
        contract: {
          id: contract._id,
          contractNumber: contract.contractNumber,
          policyNumber: contract.policyId?.policyNumber,
          status: contract.status,
          customer: {
            id: contract.customerId._id,
            name: contract.customerId.fullName,
            email: contract.customerId.email,
            phone: contract.customerId.phone
          },
          coverage: contract.coverageDetails,
          vehicle: contract.vehicle || contract.vehicleDetails
        }
      };

    } catch (error) {
      console.error('Error validating contract for payout:', error);
      return {
        isValid: false,
        error: 'VALIDATION_ERROR',
        message: 'An error occurred while validating the contract. Please try again or contact support.',
        details: error.message
      };
    }
  }

  /**
   * Check if accident already has a payout
   * @param {String} accidentId - Accident MongoDB ObjectId
   * @returns {Object} - Duplicate check result
   */
  async checkDuplicatePayout(accidentId) {
    try {
      const accident = await AccidentReport.findById(accidentId);
      
      if (!accident) {
        return {
          isDuplicate: false,
          error: 'ACCIDENT_NOT_FOUND',
          message: 'Accident report not found.'
        };
      }

      // Check if payout already exists
      if (accident.payout && accident.payout.status === 'paid') {
        return {
          isDuplicate: true,
          error: 'DUPLICATE_PAYOUT',
          message: 'This accident has already been paid. Duplicate payouts are not allowed.',
          existingPayout: {
            amount: accident.payout.amount,
            currency: accident.payout.currency,
            reference: accident.payout.paymentReference,
            paidAt: accident.payout.paidAt,
            paidBy: accident.payout.paidBy
          }
        };
      }

      // Check if payout is in progress
      if (accident.payout && ['processing', 'pending'].includes(accident.payout.status)) {
        return {
          isDuplicate: true,
          error: 'PAYOUT_IN_PROGRESS',
          message: `A payout is already ${accident.payout.status} for this accident. Please wait for it to complete or cancel it first.`,
          existingPayout: {
            status: accident.payout.status,
            amount: accident.payout.amount,
            reference: accident.payout.paymentReference
          }
        };
      }

      return {
        isDuplicate: false,
        accident
      };

    } catch (error) {
      console.error('Error checking duplicate payout:', error);
      return {
        isDuplicate: false,
        error: 'CHECK_ERROR',
        message: 'Error checking for duplicate payouts.',
        details: error.message
      };
    }
  }

  /**
   * Validate accident status before payout
   * @param {Object} accident - Accident document
   * @returns {Object} - Validation result
   */
  validateAccidentStatus(accident) {
    if (!accident) {
      return {
        isValid: false,
        error: 'ACCIDENT_NOT_FOUND',
        message: 'Accident report not found.'
      };
    }

    // Check if accident is approved
    if (accident.status !== 'approved') {
      return {
        isValid: false,
        error: 'ACCIDENT_NOT_APPROVED',
        message: `Accident must be APPROVED before payout. Current status: ${accident.status.toUpperCase()}. Please approve the accident first.`
      };
    }

    return {
      isValid: true,
      accident
    };
  }

  /**
   * Initiate accident payout with comprehensive validation
   * @param {String} accidentId - Accident MongoDB ObjectId
   * @param {Object} payoutData - Payout details
   * @param {Object} adminUser - Admin user initiating payout
   * @returns {Object} - Payout initiation result
   */
  async initiateAccidentPayout(accidentId, payoutData, adminUser) {
    const session = await mongoose.startSession();
    session.startTransaction();

    try {
      // Step 1: Check for duplicate payout
      console.log('🔍 Step 1: Checking for duplicate payout...');
      const duplicateCheck = await this.checkDuplicatePayout(accidentId);
      
      if (duplicateCheck.isDuplicate) {
        await session.abortTransaction();
        return {
          success: false,
          error: duplicateCheck.error,
          message: duplicateCheck.message,
          existingPayout: duplicateCheck.existingPayout
        };
      }

      if (duplicateCheck.error && duplicateCheck.error !== 'ACCIDENT_NOT_FOUND') {
        await session.abortTransaction();
        return {
          success: false,
          error: duplicateCheck.error,
          message: duplicateCheck.message
        };
      }

      const accident = duplicateCheck.accident;

      // Step 2: Validate accident status
      console.log('✅ Step 2: Validating accident status...');
      const statusValidation = this.validateAccidentStatus(accident);
      
      if (!statusValidation.isValid) {
        await session.abortTransaction();
        return {
          success: false,
          error: statusValidation.error,
          message: statusValidation.message
        };
      }

      // Step 3: Validate contract
      console.log('🔐 Step 3: Validating contract status...');
      const contractValidation = await this.validateContractForPayout(accident.contractId || accident.policyId);
      
      if (!contractValidation.isValid) {
        await session.abortTransaction();
        return {
          success: false,
          error: contractValidation.error,
          message: contractValidation.message,
          contractStatus: contractValidation.contractStatus,
          contract: contractValidation.contract
        };
      }

      // Step 4: Update accident with payout initiation
      console.log('💰 Step 4: Initiating payout...');
      accident.payout = {
        status: 'processing',
        amount: payoutData.amount,
        currency: payoutData.currency || 'ETB',
        paymentMethod: payoutData.paymentMethod || 'chapa',
        paidBy: adminUser._id || adminUser.id,
        notes: payoutData.notes || `Payout initiated for accident ${accident.reportNumber}`
      };

      await accident.save({ session });

      await session.commitTransaction();

      console.log('✅ Payout initiated successfully');

      return {
        success: true,
        message: 'Payout initiated successfully. Contract validated and payout is being processed.',
        accident: {
          id: accident._id,
          reportNumber: accident.reportNumber,
          status: accident.status
        },
        payout: accident.payout,
        contract: contractValidation.contract
      };

    } catch (error) {
      await session.abortTransaction();
      console.error('❌ Error initiating accident payout:', error);
      
      return {
        success: false,
        error: 'PAYOUT_INITIATION_ERROR',
        message: 'Failed to initiate payout. Please try again or contact support.',
        details: error.message
      };
    } finally {
      session.endSession();
    }
  }

  /**
   * Complete accident payout after successful Chapa payment
   * @param {String} accidentId - Accident MongoDB ObjectId
   * @param {Object} paymentData - Payment completion data from Chapa
   * @returns {Object} - Completion result
   */
  async completeAccidentPayout(accidentId, paymentData) {
    try {
      const accident = await AccidentReport.findById(accidentId);

      if (!accident) {
        return {
          success: false,
          error: 'ACCIDENT_NOT_FOUND',
          message: 'Accident report not found.'
        };
      }

      // Verify payout is in processing state
      if (accident.payout.status !== 'processing') {
        return {
          success: false,
          error: 'INVALID_PAYOUT_STATE',
          message: `Cannot complete payout. Current status: ${accident.payout.status}`
        };
      }

      // Update payout with completion data
      accident.payout.status = 'paid';
      accident.payout.paymentReference = paymentData.reference || paymentData.transactionReference;
      accident.payout.chapaTransactionId = paymentData.chapaTransactionId || paymentData.tx_ref;
      accident.payout.paidAt = new Date();
      accident.payout.verifiedAt = new Date();

      // Update payment status fields
      accident.paymentStatus = 'completed';
      accident.isPaid = true;

      await accident.save();

      console.log('✅ Accident payout completed successfully');

      return {
        success: true,
        message: 'Accident payout completed successfully.',
        accident: {
          id: accident._id,
          reportNumber: accident.reportNumber,
          payoutStatus: accident.payout.status,
          payoutAmount: accident.payout.amount,
          paymentReference: accident.payout.paymentReference
        }
      };

    } catch (error) {
      console.error('❌ Error completing accident payout:', error);
      
      return {
        success: false,
        error: 'PAYOUT_COMPLETION_ERROR',
        message: 'Failed to complete payout. Please contact support.',
        details: error.message
      };
    }
  }

  /**
   * Get payout eligibility for an accident
   * @param {String} accidentId - Accident MongoDB ObjectId
   * @returns {Object} - Eligibility status with detailed reasons
   */
  async getPayoutEligibility(accidentId) {
    try {
      const accident = await AccidentReport.findById(accidentId)
        .populate('contractId')
        .populate('customerId', 'fullName email');

      if (!accident) {
        return {
          eligible: false,
          reason: 'Accident report not found',
          checks: {}
        };
      }

      const checks = {
        accidentApproved: accident.status === 'approved',
        hasContract: !!accident.contractId,
        contractActive: false,
        noDuplicatePayout: accident.payout?.status !== 'paid',
        noPayoutInProgress: !['processing', 'pending'].includes(accident.payout?.status)
      };

      // Check contract status
      if (checks.hasContract) {
        const contractValidation = await this.validateContractForPayout(accident.contractId);
        checks.contractActive = contractValidation.isValid;
        checks.contractStatus = contractValidation.contract?.status || accident.contractId.status;
        checks.contractMessage = contractValidation.message;
      }

      const eligible = Object.values(checks).every(check => check === true);

      let reason = '';
      if (!checks.accidentApproved) reason = 'Accident must be approved first';
      else if (!checks.hasContract) reason = 'No contract linked to accident';
      else if (!checks.contractActive) reason = checks.contractMessage || 'Contract is not active';
      else if (!checks.noDuplicatePayout) reason = 'Payout already completed';
      else if (!checks.noPayoutInProgress) reason = 'Payout already in progress';

      return {
        eligible,
        reason: eligible ? 'Eligible for payout' : reason,
        checks,
        accident: {
          id: accident._id,
          reportNumber: accident.reportNumber,
          status: accident.status,
          customer: accident.customerId
        }
      };

    } catch (error) {
      console.error('Error checking payout eligibility:', error);
      return {
        eligible: false,
        reason: 'Error checking eligibility',
        error: error.message
      };
    }
  }
}

export default new AccidentPayoutService();
