import express from 'express';
import { protect, authorize } from '../middleware/authMiddleware.js';
import ContractWorkflowService from '../services/ContractWorkflowService.js';
import Contract from '../models/Contract.js';
import Payment from '../models/Payment.js';

const router = express.Router();
router.use(protect);
router.post('/create', async (req, res) => {
  try {
    const contract = await ContractWorkflowService.createContract(req.body, req.user.id);
    res.status(201).json({
      success: true,
      message: 'Contract created successfully',
      contract
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: error.message
    });
  }
});

router.post('/:contractId/sign', async (req, res) => {
  try {
    const { contractId } = req.params;
    const { signatureData, ipAddress, userAgent } = req.body;
    
    const contract = await ContractWorkflowService.signContract(
      contractId, 
      signatureData, 
      req.user.id, 
      req.ip || ipAddress, 
      req.get('User-Agent') || userAgent
    );
    
    res.json({
      success: true,
      message: 'Contract signed successfully',
      contract
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: error.message
    });
  }
});

router.post('/:contractId/payment', async (req, res) => {
  try {
    const { contractId } = req.params;
    const result = await ContractWorkflowService.submitPayment(contractId, req.body, req.user.id);
    
    res.json({
      success: true,
      message: 'Payment submitted successfully',
      contract: result.contract,
      payment: result.payment
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: error.message
    });
  }
});
router.get('/my-contracts', async (req, res) => {
  try {
    const contracts = await Contract.find({ customerId: req.user.id })
      .populate('policyId', 'title category premium')
      .populate('paymentDetails.paymentId')
      .sort({ createdAt: -1 });
    
    res.json({
      success: true,
      contracts
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve contracts',
      error: error.message
    });
  }
});
router.get('/:contractId/status', async (req, res) => {
  try {
    const { contractId } = req.params;
    const status = await ContractWorkflowService.getContractStatus(contractId);
    
    res.json({
      success: true,
      status
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: error.message
    });
  }
});
router.post('/:contractId/verify-payment', authorize('staff', 'admin'), async (req, res) => {
  try {
    const { contractId } = req.params;
    const { paymentId, verificationNotes } = req.body;
    
    const contract = await ContractWorkflowService.verifyPayment(
      contractId, 
      paymentId, 
      req.user.id, 
      verificationNotes
    );
    
    res.json({
      success: true,
      message: 'Payment verified successfully',
      contract
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: error.message
    });
  }
});
router.get('/pending-verification', authorize('staff', 'admin'), async (req, res) => {
  try {
    const contracts = await Contract.find({ status: 'paid' })
      .populate('customerId', 'fullName email phone')
      .populate('policyId', 'title category')
      .populate('paymentDetails.paymentId')
      .sort({ 'workflow.paidAt': 1 });
    
    res.json({
      success: true,
      contracts
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve contracts',
      error: error.message
    });
  }
});
router.post('/:contractId/approve', authorize('admin'), async (req, res) => {
  try {
    const { contractId } = req.params;
    const { approvalNotes } = req.body;
    
    const contract = await ContractWorkflowService.approveContract(
      contractId, 
      req.user.id, 
      approvalNotes
    );
    
    res.json({
      success: true,
      message: 'Contract approved successfully',
      contract
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: error.message
    });
  }
});

router.post('/:contractId/reject', authorize('admin'), async (req, res) => {
  try {
    const { contractId } = req.params;
    const { rejectionReason, rejectionDetails } = req.body;
    
    const contract = await ContractWorkflowService.rejectContract(
      contractId, 
      req.user.id, 
      rejectionReason, 
      rejectionDetails
    );
    
    res.json({
      success: true,
      message: 'Contract rejected',
      contract
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: error.message
    });
  }
});
router.get('/pending-approval', authorize('admin'), async (req, res) => {
  try {
    const contracts = await Contract.find({ status: 'verified' })
      .populate('customerId', 'fullName email phone')
      .populate('policyId', 'title category')
      .populate('paymentDetails.paymentId')
      .populate('workflow.verifiedBy', 'fullName')
      .sort({ 'workflow.verifiedAt': 1 });
    
    res.json({
      success: true,
      contracts
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve contracts',
      error: error.message
    });
  }
});
router.get('/all', authorize('staff', 'admin'), async (req, res) => {
  try {
    const { status, page = 1, limit = 10 } = req.query;
    
    const query = {};
    if (status) query.status = status;
    
    const contracts = await Contract.find(query)
      .populate('customerId', 'fullName email phone')
      .populate('policyId', 'title category')
      .populate('workflow.verifiedBy', 'fullName')
      .populate('workflow.approvedBy', 'fullName')
      .sort({ createdAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);
    
    const total = await Contract.countDocuments(query);
    
    res.json({
      success: true,
      contracts,
      pagination: {
        current: page,
        pages: Math.ceil(total / limit),
        total
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve contracts',
      error: error.message
    });
  }
});
router.get('/staff/active', authorize('staff', 'admin'), async (req, res) => {
  try {

    const contracts = await Contract.find({
      customerId: { $ne: null },

      $or: [
        { status: { $in: ['premium_calculated', 'payment_pending', 'payment_completed', 'Paid', 'active', 'approved'] } },
        { premiumAmount: { $gt: 0 } },
        { 'paymentDetails.status': { $exists: true } }
      ]
    })
      .populate('customerId', 'fullName email phone')
      .populate('policyId', 'title category premium')
      .sort({ createdAt: -1 });
    
    res.json({
      success: true,
      data: contracts,
      count: contracts.length
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve active contracts',
      error: error.message
    });
  }
});
router.get('/staff/payment-eligible', authorize('staff', 'admin'), async (req, res) => {
  try {
    const contracts = await Contract.find({
      customerId: { $ne: null },
      premiumAmount: { $gt: 0 }
    })
      .populate('customerId', 'fullName email phone')
      .populate('policyId', 'title category premium')
      .sort({ createdAt: -1 });
    
    res.json({
      success: true,
      data: contracts,
      count: contracts.length
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve payment eligible contracts',
      error: error.message
    });
  }
});

export default router;