import User from '../models/user.js';
import Contract from '../models/Contract.js';
import Complaint from '../models/Complaint.js';
import Accident from '../models/Accident.js';
import PremiumCalculationService from '../services/PremiumCalculationService.js';
export const getAllCustomers = async (req, res) => {
  try {
    const customers = await User.find({ role: 'customer' }).select('-password -__v').lean();
    return res.status(200).json({ success: true, data: { customers }, message: 'Customers retrieved' });
  } catch (err) {
    console.error('❌ getAllCustomers error:', err.message);
    return res.status(500).json({ success: false, error_msg: 'Failed to retrieve customers' });
  }
};

export const viewAllContracts = async (req, res) => {
  try {
    const { status, limit, page = 1 } = req.query;
    const query = {};
    if (status) {
      query.status = status;
    }
    if (status === 'premium_calculated' || status === 'payment_pending') {
      query.customerId = { $ne: null };
    }
    let contractQuery = Contract.find(query)
      .populate('customerId', 'fullName email phone')
      .populate('policyId', 'title category premium')
      .sort({ createdAt: -1 });
    if (limit) {
      const skip = (parseInt(page) - 1) * parseInt(limit);
      contractQuery = contractQuery.limit(parseInt(limit)).skip(skip);
    }
    
    const contracts = await contractQuery.lean();
    const validContracts = contracts.filter(contract => contract.customerId);
    return res.status(200).json({ success: true, data: { contracts: validContracts }, message: 'Contracts retrieved' });
  } catch (err) {
    console.error('❌ viewAllContracts error:', err.message);
    return res.status(500).json({ success: false, error_msg: 'Failed to retrieve contracts' });
  }
};

export const createContract = async (req, res) => {
  try {
    // Parse JSON fields from FormData
    const vehicleDetails = req.body.vehicleDetails ? JSON.parse(req.body.vehicleDetails) : {};
    const coverageDetails = req.body.coverageDetails ? JSON.parse(req.body.coverageDetails) : {};
    const ownerDetails = req.body.ownerDetails ? JSON.parse(req.body.ownerDetails) : {};
    const additionalCoverage = req.body.additionalCoverage ? JSON.parse(req.body.additionalCoverage) : [];
    const terms = req.body.terms ? JSON.parse(req.body.terms) : {};
    
    const { 
      customerId, 
      policyId, 
      staffId,
      status = 'draft'
    } = req.body;
    
    // Handle uploaded vehicle photo
    if (req.file) {
      vehicleDetails.vehiclePhoto = req.file.url || req.file.path;
    }
    
    if (!customerId) {
      return res.status(400).json({ success: false, error_msg: 'Customer ID is required' });
    }

    if (!policyId) {
      return res.status(400).json({ success: false, error_msg: 'Policy ID is required' });
    }

    if (!vehicleDetails || !vehicleDetails.make || !vehicleDetails.model) {
      return res.status(400).json({ success: false, error_msg: 'Vehicle details (make and model) are required' });
    }

    // Validate plate number format: 2 capital letters + 5 digits (total 7 characters)
    if (!vehicleDetails.plateNumber) {
      return res.status(400).json({ 
        success: false, 
        error_msg: 'Plate number is required' 
      });
    }

    const plateNumber = vehicleDetails.plateNumber.trim().toUpperCase();
    const plateRegex = /^[A-Z]{2}\d{5}$/;
    
    if (!plateRegex.test(plateNumber)) {
      return res.status(400).json({ 
        success: false, 
        error_msg: 'Invalid plate number format. Must be exactly 7 characters: 2 capital letters followed by 5 digits (e.g., AA12345)' 
      });
    }

    // Check plate number uniqueness
    const existingContract = await Contract.findOne({ 
      'vehicleDetails.plateNumber': plateNumber 
    });

    if (existingContract) {
      return res.status(400).json({ 
        success: false, 
        error_msg: `Plate number ${plateNumber} is already registered in the system. Each vehicle must have a unique plate number.`,
        field: 'plateNumber'
      });
    }
    const contractCount = await Contract.countDocuments();
    const contractNumber = `CT-${Date.now()}-${(contractCount + 1).toString().padStart(4, '0')}`;
    
    // Normalize plate number to uppercase
    const normalizedPlateNumber = plateNumber;

    const contractData = {
      customerId,
      policyId,
      contractNumber,

      vehicle: {
        make: vehicleDetails.make,
        model: vehicleDetails.model,
        plateNumber: normalizedPlateNumber,
        year: vehicleDetails.year,
        vin: vehicleDetails.vin,
        engineNumber: vehicleDetails.engineNumber,
        chassisNumber: vehicleDetails.chassisNumber,
        color: vehicleDetails.color,
        bodyType: vehicleDetails.bodyType,
        fuelType: vehicleDetails.fuelType
      },

      vehicleDetails: {
        ...vehicleDetails,
        plateNumber: normalizedPlateNumber
      },
      coverageDetails,
      ownerDetails,
      additionalCoverage: additionalCoverage || [],
      terms: terms || {},
      policyType: coverageDetails?.type || 'comprehensive',
      status,
      premiumAmount: coverageDetails?.premium ? parseFloat(coverageDetails.premium) : 0,
      startDate: coverageDetails?.startDate ? new Date(coverageDetails.startDate) : null,
      endDate: coverageDetails?.endDate ? new Date(coverageDetails.endDate) : null,
      createdBy: staffId || req.user?._id,
      paymentStatus: 'unpaid'
    };
    
    const contract = new Contract(contractData);
    await contract.save();
    const populatedContract = await Contract.findById(contract._id)
      .populate('customerId', 'fullName email phone')
      .lean();

    return res.status(201).json({ 
      success: true, 
      data: { contract: populatedContract }, 
      message: 'Contract created successfully' 
    });

  } catch (err) {
    console.error('❌ createContract error:', err.message);
    return res.status(500).json({ 
      success: false, 
      error_msg: 'Failed to create contract',
      details: process.env.NODE_ENV === 'development' ? err.message : undefined
    });
  }
};
export const calculatePremium = async (req, res) => {
  try {
    const { id } = req.params;
    const { premiumAmount, premiumBreakdown, calculatedBy } = req.body;

    if (typeof premiumAmount !== 'number' && isNaN(Number(premiumAmount))) {
      return res.status(400).json({ success: false, error_msg: 'premiumAmount must be a number' });
    }

    const update = {
      premiumAmount: Number(premiumAmount),
      premiumBreakdown: premiumBreakdown || {},
      calculatedBy: calculatedBy || req.user?._id,
      status: 'premium_calculated',
      paymentStatus: 'unpaid',
      premiumCalculatedAt: new Date()
    };

    const contract = await Contract.findByIdAndUpdate(id, update, { new: true })
      .populate('customerId', 'fullName email phone')
      .lean();
    
    if (!contract) return res.status(404).json({ success: false, error_msg: 'Contract not found' });
    await Contract.findByIdAndUpdate(id, {
      $push: {
        notifications: {
          type: 'premium_calculated',
          message: `Your insurance premium has been calculated at ${premiumAmount} ETB annually. Please review and proceed with payment to activate your policy.`,
          sentBy: req.user?._id,
          sentAt: new Date(),
          data: {
            premiumAmount,
            contractNumber: contract.contractNumber || contract._id.toString().slice(-6)
          }
        }
      }
    });

    return res.status(200).json({ 
      success: true, 
      data: { contract }, 
      message: 'Premium calculated and customer notified successfully' 
    });
  } catch (err) {
    console.error('❌ calculatePremium error:', err.message);
    return res.status(500).json({ success: false, error_msg: 'Failed to calculate premium' });
  }
};
export const notifyCustomer = async (req, res) => {
  try {
    const { id } = req.params;
    const { type, message, data } = req.body;

    const contract = await Contract.findById(id)
      .populate('customerId', 'fullName email phone');
    
    if (!contract) {
      return res.status(404).json({
        success: false,
        error_msg: 'Contract not found'
      });
    }
    const notification = {
      type,
      message,
      sentBy: req.user?._id,
      sentAt: new Date(),
      data: {
        contractNumber: contract.contractNumber || contract._id.toString().slice(-6),
        ...data
      }
    };

    await Contract.findByIdAndUpdate(id, {
      $push: { notifications: notification }
    });

    return res.status(200).json({
      success: true,
      message: 'Customer notified successfully'
    });
  } catch (err) {
    console.error('❌ notifyCustomer error:', err.message);
    return res.status(500).json({
      success: false,
      error_msg: 'Failed to notify customer'
    });
  }
};

export const getComplaints = async (req, res) => {
  try {
    const complaints = await Complaint.find().populate('user', 'fullName email').lean();
    return res.status(200).json({ success: true, data: { complaints }, message: 'Complaints retrieved' });
  } catch (err) {
    console.error('❌ getComplaints error:', err.message);
    return res.status(500).json({ success: false, error_msg: 'Failed to retrieve complaints' });
  }
};

export const updateComplaintStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;
    const valid = ['Pending', 'In Progress', 'Resolved'];
    if (!valid.includes(status)) return res.status(400).json({ success: false, error_msg: 'Invalid status' });
    const complaint = await Complaint.findByIdAndUpdate(id, { status, respondedBy: req.user?._id }, { new: true }).lean();
    if (!complaint) return res.status(404).json({ success: false, error_msg: 'Complaint not found' });
    return res.status(200).json({ success: true, data: { complaint }, message: 'Complaint status updated' });
  } catch (err) {
    console.error('❌ updateComplaintStatus error:', err.message);
    return res.status(500).json({ success: false, error_msg: 'Failed to update complaint' });
  }
};

export const getAccidentReports = async (req, res) => {
  try {
    const accidents = await Accident.find().lean();
    return res.status(200).json({ success: true, data: { accidents }, message: 'Accidents retrieved' });
  } catch (err) {
    console.error('❌ getAccidentReports error:', err.message);
    return res.status(500).json({ success: false, error_msg: 'Failed to retrieve accidents' });
  }
};

export const updateReportStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;
    const valid = ['pending', 'under_review', 'approved', 'rejected', 'settled'];
    if (!valid.includes(status)) return res.status(400).json({ success: false, error_msg: 'Invalid status' });
    const accident = await Accident.findByIdAndUpdate(id, { status }, { new: true }).lean();
    if (!accident) return res.status(404).json({ success: false, error_msg: 'Accident not found' });
    return res.status(200).json({ success: true, data: { accident }, message: 'Accident status updated' });
  } catch (err) {
    console.error('❌ updateReportStatus error:', err.message);
    return res.status(500).json({ success: false, error_msg: 'Failed to update accident report' });
  }
};
export const calculatePremiumAdvanced = async (req, res) => {
  try {
    const { vehicleData, coverageData, customerData } = req.body;

    if (!vehicleData || !vehicleData.make || !vehicleData.model) {
      return res.status(400).json({ 
        success: false, 
        error_msg: 'Vehicle make and model are required' 
      });
    }

    const calculation = await PremiumCalculationService.calculatePremium(
      vehicleData,
      coverageData || { type: 'comprehensive' },
      { ...customerData, staffId: req.user?._id }
    );

    return res.status(200).json({ 
      success: true, 
      data: { calculation }, 
      message: 'Premium calculated successfully' 
    });

  } catch (err) {
    console.error('❌ calculatePremiumAdvanced error:', err.message);
    return res.status(500).json({ 
      success: false, 
      error_msg: 'Failed to calculate premium',
      details: process.env.NODE_ENV === 'development' ? err.message : undefined
    });
  }
};
export const savePremiumCalculation = async (req, res) => {
  try {
    const { calculation, contractId } = req.body;

    if (!calculation) {
      return res.status(400).json({ 
        success: false, 
        error_msg: 'Calculation data is required' 
      });
    }

    const savedCalculation = await PremiumCalculationService.saveCalculation(
      calculation,
      req.user?._id
    );
    if (contractId) {
      await Contract.findByIdAndUpdate(contractId, {
        premiumAmount: calculation.finalPremium,
        premiumBreakdown: calculation.breakdown,
        calculatedBy: req.user?._id,
        status: 'premium_calculated'
      });
    }

    return res.status(200).json({ 
      success: true, 
      data: { calculation: savedCalculation }, 
      message: 'Premium calculation saved successfully' 
    });

  } catch (err) {
    console.error('❌ savePremiumCalculation error:', err.message);
    return res.status(500).json({ 
      success: false, 
      error_msg: 'Failed to save premium calculation',
      details: process.env.NODE_ENV === 'development' ? err.message : undefined
    });
  }
};
export const getPremiumHistory = async (req, res) => {
  try {
    const { page = 1, limit = 10, search, status } = req.query;
    
    const filters = {};
    if (search) filters.search = search;
    if (status) filters.status = status;

    const history = await PremiumCalculationService.getCalculationHistory(
      req.user?._id,
      filters
    );

    return res.status(200).json({ 
      success: true, 
      data: { 
        calculations: history,
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total: history.length
        }
      }, 
      message: 'Premium calculation history retrieved successfully' 
    });

  } catch (err) {
    console.error('❌ getPremiumHistory error:', err.message);
    return res.status(500).json({ 
      success: false, 
      error_msg: 'Failed to retrieve premium calculation history'
    });
  }
};
export const confirmVehicleValue = async (req, res) => {
  try {
    const { id } = req.params;
    const { notes } = req.body;

    const contract = await Contract.findById(id);
    if (!contract) {
      return res.status(404).json({ success: false, error_msg: 'Contract not found' });
    }
    contract.vehicleValueConfirmation = {
      ...contract.vehicleValueConfirmation,
      finalValue: contract.vehicleValueConfirmation?.customerEstimate || 0,
      status: 'customer_confirmed',
      staffNotes: notes || 'Vehicle value confirmed as estimated by customer',
      confirmedBy: req.user?._id,
      confirmedAt: new Date()
    };

    await contract.save();

    return res.status(200).json({
      success: true,
      data: contract,
      message: 'Vehicle value confirmed successfully'
    });

  } catch (err) {
    console.error('❌ confirmVehicleValue error:', err.message);
    return res.status(500).json({
      success: false,
      error_msg: 'Failed to confirm vehicle value'
    });
  }
};
export const adjustVehicleValue = async (req, res) => {
  try {
    const { id } = req.params;
    const { adjustedValue, staffNotes } = req.body;

    if (!adjustedValue || adjustedValue <= 0) {
      return res.status(400).json({ success: false, error_msg: 'Valid adjusted value is required' });
    }

    const contract = await Contract.findById(id);
    if (!contract) {
      return res.status(404).json({ success: false, error_msg: 'Contract not found' });
    }
    contract.vehicleValueConfirmation = {
      ...contract.vehicleValueConfirmation,
      staffAdjustment: parseFloat(adjustedValue),
      status: 'staff_adjusted',
      staffNotes: staffNotes || 'Vehicle value adjusted by staff',
      adjustedBy: req.user?._id,
      adjustedAt: new Date()
    };

    await contract.save();

    return res.status(200).json({
      success: true,
      data: contract,
      message: 'Vehicle value adjusted successfully'
    });

  } catch (err) {
    console.error('❌ adjustVehicleValue error:', err.message);
    return res.status(500).json({
      success: false,
      error_msg: 'Failed to adjust vehicle value'
    });
  }
};
export const getContractsPendingApproval = async (req, res) => {
  try {
    const contracts = await Contract.find({
      status: { $in: ['payment_completed', 'admin_review'] }
    })
      .populate('customerId', 'fullName email phone')
      .populate('calculatedBy', 'fullName email')
      .sort({ paymentDate: -1, createdAt: -1 })
      .lean();

    return res.status(200).json({
      success: true,
      data: contracts,
      message: 'Contracts pending approval retrieved successfully'
    });

  } catch (err) {
    console.error('❌ getContractsPendingApproval error:', err.message);
    return res.status(500).json({
      success: false,
      error_msg: 'Failed to retrieve contracts pending approval'
    });
  }
};
export const approveContract = async (req, res) => {
  try {
    const { id } = req.params;
    const { decision, notes, conditions } = req.body;

    if (!decision || !['approved', 'rejected'].includes(decision)) {
      return res.status(400).json({
        success: false,
        error_msg: 'Valid decision (approved/rejected) is required'
      });
    }

    if (decision === 'rejected' && !notes?.trim()) {
      return res.status(400).json({
        success: false,
        error_msg: 'Rejection reason is required'
      });
    }

    const contract = await Contract.findById(id)
      .populate('customerId', 'fullName email phone');

    if (!contract) {
      return res.status(404).json({
        success: false,
        error_msg: 'Contract not found'
      });
    }

    if (!['payment_completed', 'admin_review'].includes(contract.status)) {
      return res.status(400).json({
        success: false,
        error_msg: 'Contract is not eligible for approval'
      });
    }
    contract.status = decision;
    contract.adminDecision = {
      decision,
      notes: notes || '',
      conditions: conditions || '',
      decidedBy: req.user._id,
      decidedAt: new Date()
    };

    if (decision === 'approved') {
      contract.approvedAt = new Date();
      contract.approvedBy = req.user._id;
      const policyCount = await Contract.countDocuments({ status: 'approved' });
      contract.policyNumber = `POL-${Date.now()}-${(policyCount + 1).toString().padStart(4, '0')}`;
    } else {
      contract.rejectedAt = new Date();
      contract.rejectedBy = req.user._id;
      contract.rejectionReason = {
        category: 'admin_decision',
        details: notes,
        rejectedBy: req.user._id,
        rejectedAt: new Date()
      };
    }

    await contract.save();
    const notification = {
      type: decision === 'approved' ? 'contract_approved' : 'contract_rejected',
      message: decision === 'approved' 
        ? `Your insurance contract has been approved! Policy number: ${contract.policyNumber}`
        : `Your insurance contract has been rejected. Reason: ${notes}`,
      sentBy: req.user._id,
      sentAt: new Date(),
      data: {
        contractNumber: contract.contractNumber,
        policyNumber: contract.policyNumber,
        decision,
        notes,
        conditions
      }
    };

    await Contract.findByIdAndUpdate(id, {
      $push: { notifications: notification }
    });
    try {
      const NotificationService = (await import('../services/NotificationService.js')).default;
      await NotificationService.sendContractDecisionNotification(contract, decision, notes);
    } catch (notificationError) {
      console.error('❌ Notification sending failed:', notificationError.message);

    }

    return res.status(200).json({
      success: true,
      data: contract,
      message: `Contract ${decision} successfully`
    });

  } catch (err) {
    console.error('❌ approveContract error:', err.message);
    return res.status(500).json({
      success: false,
      error_msg: 'Failed to process contract approval',
      details: process.env.NODE_ENV === 'development' ? err.message : undefined
    });
  }
};