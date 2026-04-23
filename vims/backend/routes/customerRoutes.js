import express from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import Contract from '../models/Contract.js';
import Policy from '../models/policy.js';
import PaymentReminder from '../models/PaymentReminder.js';
import Claim from '../models/claim.js';
import AccidentReport from '../models/AccidentReport.js';
import Accident from '../models/Accident.js';
import { protect as authMiddleware } from '../middleware/authMiddleware.js';
import NotificationService from '../services/NotificationService.js';

const router = express.Router();
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadPath = 'uploads/contracts';
    if (!fs.existsSync(uploadPath)) {
      fs.mkdirSync(uploadPath, { recursive: true });
    }
    cb(null, uploadPath);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, file.fieldname + '-' + uniqueSuffix + path.extname(file.originalname));
  }
});

const fileFilter = (req, file, cb) => {

  const allowedTypes = /jpeg|jpg|png|pdf|doc|docx/;
  const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
  const mimetype = allowedTypes.test(file.mimetype);

  if (mimetype && extname) {
    return cb(null, true);
  } else {
    cb(new Error('Only images and documents are allowed'));
  }
};

const upload = multer({
  storage: storage,
  limits: {
    fileSize: 5 * 1024 * 1024
  },
  fileFilter: fileFilter
});
router.get('/dashboard', authMiddleware, async (req, res) => {
  try {
    const customerId = req.user._id;
    
    const [contracts, paymentReminders, notifications, claims, accidentReports] = await Promise.all([
      Contract.find({ customerId })
        .populate('calculatedBy', 'fullName email')
        .populate('policyId', 'title category premium')
        .sort({ createdAt: -1 })
        .limit(10),
      PaymentReminder.find({ customerId })
        .populate('contractId', 'contractNumber vehicleDetails')
        .populate('staffId', 'fullName email phone')
        .sort({ 
          status: 1,
          dueDate: 1
        })
        .limit(10),
      Promise.resolve([]),
      Claim.find({ customerId })
        .populate('policyId', 'policyNumber title')
        .sort({ createdAt: -1 })
        .limit(10),
      AccidentReport.find({ customerId })
        .populate('customerId', 'fullName email phone')
        .sort({ createdAt: -1 })
        .limit(10)
    ]);
    
    // Combine claims and accident reports for the "My Claims" count
    const allClaims = [...claims, ...accidentReports];
    const paymentReminderNotifications = paymentReminders
      .filter(reminder => reminder.status !== 'paid')
      .map(reminder => ({
        _id: `payment-reminder-${reminder._id}`,
        type: 'payment_reminder',
        title: 'Payment Reminder',
        message: `Payment due for contract ${reminder.contractId?.contractNumber || reminder.contractId?._id?.slice(-6)}: ${reminder.paymentAmount.toLocaleString()} ETB`,
        contractId: reminder.contractId?._id,
        reminderId: reminder._id,
        dueDate: reminder.dueDate,
        amount: reminder.paymentAmount,
        createdAt: reminder.createdAt,
        read: reminder.status === 'viewed',
        priority: new Date(reminder.dueDate) < new Date() ? 'high' : 'normal'
      }));
    const allNotifications = [...notifications, ...paymentReminderNotifications]
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

    res.json({
      success: true,
      data: {
        contracts,
        claims: allClaims,
        notifications: allNotifications,
        paymentReminders: paymentReminders.map(reminder => ({
          ...reminder.toObject(),
          isOverdue: new Date(reminder.dueDate) < new Date(),
          remainingAmount: reminder.paymentAmount - (reminder.paidAmount || 0)
        }))
      },
      meta: {
        contractsCount: contracts.length,
        claimsCount: allClaims.length,
        activePaymentReminders: paymentReminders.filter(r => r.status !== 'paid').length,
        overduePaymentReminders: paymentReminders.filter(r => 
          r.status !== 'paid' && new Date(r.dueDate) < new Date()
        ).length,
        totalOutstanding: paymentReminders
          .filter(r => r.status !== 'paid')
          .reduce((sum, r) => sum + (r.paymentAmount - (r.paidAmount || 0)), 0)
      }
    });
  } catch (error) {
    console.error('Error fetching customer dashboard data:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch dashboard data',
      error: error.message
    });
  }
});
router.get('/policies', authMiddleware, async (req, res) => {
  try {
    const { category, sortBy, search, limit = 50 } = req.query;
    let query = { 
      customer: { $exists: false },
      title: { $exists: true },
      status: 'active'
    };
    if (category && category !== 'all') {
      query.category = category;
    }
    if (search) {
      query.$or = [
        { title: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } },
        { category: { $regex: search, $options: 'i' } },
        { subCategory: { $regex: search, $options: 'i' } }
      ];
    }
    let sortCriteria = {};
    switch (sortBy) {
      case 'premium_low':
        sortCriteria = { premium: 1 };
        break;
      case 'premium_high':
        sortCriteria = { premium: -1 };
        break;
      case 'alphabetical':
        sortCriteria = { title: 1 };
        break;
      case 'category':
        sortCriteria = { category: 1, premium: 1 };
        break;
      default:
        sortCriteria = { category: 1, premium: 1 };
    }
    const policies = await Policy.find(query)
      .select('code title category subCategory description premium premiumRatePercent compensation shortTermRules coverageType status createdAt')
      .sort(sortCriteria)
      .limit(parseInt(limit));
    const totalPolicies = await Policy.countDocuments(query);
    const categories = await Policy.distinct('category', { 
      customer: { $exists: false },
      status: 'active'
    });
    const premiumStats = await Policy.aggregate([
      { $match: query },
      {
        $group: {
          _id: null,
          minPremium: { $min: '$premium' },
          maxPremium: { $max: '$premium' },
          avgPremium: { $avg: '$premium' }
        }
      }
    ]);
    const enhancedPolicies = policies.map(policy => {
      const policyObj = policy.toObject();
      return {
        ...policyObj,

        formattedPremium: `ብር ${policyObj.premium?.toLocaleString() || '0'}`,
        highlights: getPolicyHighlights(policyObj),
        coverageSummary: getCoverageSummary(policyObj),
        keyBenefits: getKeyBenefits(policyObj),
        termsSummary: getTermsSummary(policyObj),
        popularityScore: Math.floor(Math.random() * 100) + 1,
        rating: Math.floor(Math.random() * 2) + 4,
        availableDiscounts: getAvailableDiscounts(policyObj),
        paymentOptions: getPaymentOptions(policyObj)
      };
    });
    
    res.json({
      success: true,
      data: enhancedPolicies,
      meta: {
        total: totalPolicies,
        count: enhancedPolicies.length,
        categories: categories,
        premiumRange: premiumStats[0] || { minPremium: 0, maxPremium: 0, avgPremium: 0 }
      }
    });
  } catch (error) {
    console.error('Error fetching policies:', error);
    const mockPolicies = [
      {
        _id: 'mock-policy-1',
        title: 'Comprehensive Car Insurance',
        category: 'Private Car',
        description: 'Full coverage for private vehicles',
        premium: 137500,
        status: 'active'
      },
      {
        _id: 'mock-policy-2',
        title: 'Third Party Insurance',
        category: 'Third Party', 
        description: 'Basic third party coverage',
        premium: 82500,
        status: 'active'
      },
      {
        _id: 'mock-policy-3',
        title: 'Commercial Vehicle Insurance',
        category: 'Commercial Vehicle',
        description: 'Coverage for commercial vehicles',
        premium: 275000,
        status: 'active'
      }
    ];
    
    console.log('Database error, returning mock policies for testing');
    res.json({
      success: true,
      data: mockPolicies,
      meta: {
        total: mockPolicies.length,
        count: mockPolicies.length,
        categories: ['Private Car', 'Third Party', 'Commercial Vehicle'],
        premiumRange: { minPremium: 82500, maxPremium: 275000, avgPremium: 165000 },
        note: 'Mock data - database connection issue'
      }
    });
  }
});
function getPolicyHighlights(policy) {
  const highlights = [];
  
  if (policy.premium < 100000) {
    highlights.push('💰 Affordable Premium');
  }
  if (policy.compensation?.death > 5000000) {
    highlights.push('🛡️ High Coverage Limits');
  }
  if (policy.category === 'Private Car') {
    highlights.push('🚗 Personal Vehicle');
  }
  if (policy.category === 'Commercial Vehicle') {
    highlights.push('🚛 Commercial Use');
  }
  if (policy.coverageType === 'comprehensive') {
    highlights.push('📋 Comprehensive Coverage');
  }
  if (policy.premiumRatePercent <= 3.0) {
    highlights.push('📉 Low Rate');
  }
  
  return highlights;
}

function getCoverageSummary(policy) {
  return {
    deathCoverage: policy.compensation?.death || 0,
    injuryCoverage: policy.compensation?.injury || 0,
    propertyDamage: policy.compensation?.propertyDamage || 0,
    coverageType: policy.coverageType || 'standard',
    premiumRate: policy.premiumRatePercent || 0
  };
}

function getKeyBenefits(policy) {
  const baseBenefits = [
    '24/7 Emergency Assistance',
    'Nationwide Coverage',
    'Online Claim Processing',
    'Mobile App Support'
  ];
  
  const categoryBenefits = {
    'Private Car': [
      'Personal Accident Cover',
      'Third Party Liability',
      'Fire & Theft Protection'
    ],
    'Commercial Vehicle': [
      'Business Use Coverage',
      'Goods in Transit',
      'Public Liability'
    ],
    'Motorcycle': [
      'Helmet Protection',
      'Passenger Cover',
      'Accessories Cover'
    ],
    'Third Party': [
      'Legal Protection',
      'Emergency Services',
      'Minimum Required Coverage'
    ]
  };
  
  return [...baseBenefits, ...(categoryBenefits[policy.category] || [])];
}

function getTermsSummary(policy) {
  return {
    policyTerm: '12 months',
    renewalNotice: '30 days',
    claimNotification: '7 days',
    gracePeriod: '15 days',
    minimumAge: policy.category === 'Motorcycle' ? 18 : 21,
    drivingExperience: policy.category === 'Commercial Vehicle' ? '3 years' : '1 year'
  };
}

function getAvailableDiscounts(policy) {
  const discounts = [];
  
  discounts.push({ name: 'No Claim Bonus', percentage: 50, description: 'Up to 50% for claim-free years' });
  discounts.push({ name: 'Online Purchase', percentage: 5, description: '5% discount for online applications' });
  discounts.push({ name: 'Multi-Policy', percentage: 15, description: '15% off additional policies' });
  
  if (policy.category === 'Private Car') {
    discounts.push({ name: 'Safe Driver', percentage: 20, description: 'Clean driving record bonus' });
    discounts.push({ name: 'Anti-Theft Device', percentage: 10, description: 'Security system discount' });
  }
  
  if (policy.category === 'Commercial Vehicle') {
    discounts.push({ name: 'Fleet Discount', percentage: 25, description: 'Multiple vehicle discount' });
    discounts.push({ name: 'Safety Training', percentage: 15, description: 'Driver training program discount' });
  }
  
  return discounts;
}

function getPaymentOptions(policy) {
  return {
    annual: {
      discount: 10,
      description: '10% discount for annual payment'
    },
    semiAnnual: {
      installments: 2,
      description: 'Pay in 2 installments'
    },
    quarterly: {
      installments: 4,
      description: 'Pay in 4 quarterly installments'
    },
    monthly: {
      installments: 12,
      surcharge: 5,
      description: 'Monthly payments with 5% surcharge'
    }
  };
}
router.post('/quotes/request', authMiddleware, async (req, res) => {
  try {
    const {
      policyId,
      contactInfo,
      vehicleInfo,
      preferences,
      driverInfo,
      quote
    } = req.body;
    const quoteRequest = {
      id: `QR-${Date.now()}`,
      policyId,
      customerId: req.user._id,
      contactInfo,
      vehicleInfo,
      preferences,
      driverInfo,
      quote,
      status: 'pending',
      createdAt: new Date(),
      expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000)
    };
    res.status(201).json({
      success: true,
      data: quoteRequest,
      message: 'Quote request submitted successfully'
    });
  } catch (error) {
    console.error('Error submitting quote request:', error);
    res.status(500).json({
      success: false,
      error_msg: 'Failed to submit quote request'
    });
  }
});
router.get('/contracts', authMiddleware, async (req, res) => {
  try {
    const contracts = await Contract.find({ customerId: req.user._id })
      .populate('calculatedBy', 'fullName email')
      .populate('policyId', 'title category premium')
      .sort({ createdAt: -1 });

    res.json({
      success: true,
      data: contracts
    });
  } catch (error) {
    console.error('Error fetching customer contracts:', error);
    res.status(500).json({
      success: false,
      error_msg: 'Failed to fetch contracts'
    });
  }
});
router.get('/contracts/:contractId', authMiddleware, async (req, res) => {
  try {
    const contract = await Contract.findOne({
      _id: req.params.contractId,
      customerId: req.user._id
    })
      .populate('calculatedBy', 'fullName email phone')
      .populate('policyId', 'title category premium description');

    if (!contract) {
      return res.status(404).json({
        success: false,
        error_msg: 'Contract not found'
      });
    }

    res.json({
      success: true,
      data: contract
    });
  } catch (error) {
    console.error('Error fetching contract details:', error);
    res.status(500).json({
      success: false,
      error_msg: 'Failed to fetch contract details'
    });
  }
});
router.get('/notifications', authMiddleware, async (req, res) => {
  try {

    const contracts = await Contract.find({ customerId: req.user._id });
    const notifications = [];

    contracts.forEach(contract => {
      if (contract.premiumAmount && ['payment_pending', 'premium_calculated'].includes(contract.status)) {
        notifications.push({
          _id: `premium-${contract._id}`,
          type: 'premium_calculated',
          title: 'Premium Calculated',
          message: `Your premium for contract ${contract.contractNumber || contract._id.slice(-6)} has been calculated: ${contract.premiumAmount} ETB. Please proceed with payment.`,
          contractId: contract._id,
          createdAt: contract.updatedAt,
          read: false
        });
      }

      if (['approved', 'active', 'payment_completed', 'paid'].includes(contract.status)) {
        notifications.push({
          _id: `approved-${contract._id}`,
          type: 'contract_approved',
          title: 'Contract Approved',
          message: `Your insurance contract ${contract.contractNumber || contract._id.slice(-6)} has been approved and is now active.`,
          contractId: contract._id,
          createdAt: contract.updatedAt,
          read: false
        });
      }

      if (contract.status === 'rejected') {
        notifications.push({
          _id: `rejected-${contract._id}`,
          type: 'contract_rejected',
          title: 'Contract Rejected',
          message: `Your insurance contract application ${contract.contractNumber || contract._id.slice(-6)} has been rejected. Please contact support for more information.`,
          contractId: contract._id,
          createdAt: contract.updatedAt,
          read: false
        });
      }
    });
    notifications.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

    res.json({
      success: true,
      data: notifications
    });
  } catch (error) {
    console.error('Error fetching notifications:', error);
    res.status(500).json({
      success: false,
      error_msg: 'Failed to fetch notifications'
    });
  }
});
router.put('/notifications/:notificationId/read', authMiddleware, async (req, res) => {
  try {
    res.json({
      success: true,
      message: 'Notification marked as read'
    });
  } catch (error) {
    console.error('Error marking notification as read:', error);
    res.status(500).json({
      success: false,
      error_msg: 'Failed to mark notification as read'
    });
  }
});
router.post('/contracts/test-submission', authMiddleware, upload.fields([
  { name: 'purchaseReceipt', maxCount: 1 },
  { name: 'ownershipCertificate', maxCount: 1 },
  { name: 'salesInvoice', maxCount: 1 },
  { name: 'vehiclePhoto', maxCount: 1 }
]), async (req, res) => {
  try {
    console.log('=== TEST SUBMISSION DEBUG ===');
    console.log('Headers:', req.headers);
    console.log('Raw body keys:', Object.keys(req.body));
    console.log('Raw body:', req.body);
    console.log('Files:', req.files);
    let contractData = req.body;
    
    if (req.headers['content-type']?.includes('multipart/form-data')) {
      console.log('Parsing as FormData...');
      contractData = {
        vehicleDetails: typeof req.body.vehicleDetails === 'string' ? JSON.parse(req.body.vehicleDetails) : req.body.vehicleDetails,
        coverageDetails: typeof req.body.coverageDetails === 'string' ? JSON.parse(req.body.coverageDetails) : req.body.coverageDetails,
        ownerDetails: typeof req.body.ownerDetails === 'string' ? JSON.parse(req.body.ownerDetails) : req.body.ownerDetails,
      };
    }
    
    console.log('Parsed contractData:', contractData);
    console.log('Vehicle details:', contractData.vehicleDetails);
    
    res.json({
      success: true,
      message: 'Test submission received successfully',
      data: {
        receivedData: contractData,
        vehicleDetails: contractData.vehicleDetails,
        hasVehicleDetails: !!contractData.vehicleDetails,
        vehicleDetailsType: typeof contractData.vehicleDetails,
        vehicleDetailsKeys: contractData.vehicleDetails ? Object.keys(contractData.vehicleDetails) : null
      }
    });
  } catch (error) {
    console.error('Test submission error:', error);
    res.status(500).json({
      success: false,
      error_msg: 'Test submission failed: ' + error.message,
      details: error.stack
    });
  }
});
router.post('/contracts/check-uniqueness', authMiddleware, async (req, res) => {
  try {
    const { field, value } = req.body;
    
    if (!field || !value) {
      return res.status(400).json({
        success: false,
        error_msg: 'Field and value are required'
      });
    }
    let query = {};
    if (field === 'plateNumber') {
      query = { 'vehicleDetails.plateNumber': value.toUpperCase() };
    } else if (field === 'chassisNumber') {
      query = { 'vehicleDetails.chassisNumber': value.toUpperCase() };
    } else {
      return res.status(400).json({
        success: false,
        error_msg: 'Invalid field. Only plateNumber and chassisNumber are supported'
      });
    }
    const existingContract = await Contract.findOne(query);
    
    res.json({
      success: true,
      isUnique: !existingContract,
      field,
      value,
      message: existingContract 
        ? `This ${field} is already registered in our system`
        : `This ${field} is available`
    });
  } catch (error) {
    console.error('Error checking uniqueness:', error);
    res.status(500).json({
      success: false,
      error_msg: 'Failed to check uniqueness'
    });
  }
});
router.post('/contracts/apply', authMiddleware, upload.fields([
  { name: 'purchaseReceipt', maxCount: 1 },
  { name: 'ownershipCertificate', maxCount: 1 },
  { name: 'salesInvoice', maxCount: 1 },
  { name: 'vehiclePhoto', maxCount: 1 }
]), async (req, res) => {
  try {

    let contractData = req.body;
    console.log('=== BACKEND CONTRACT SUBMISSION DEBUG ===');
    console.log('Request content-type:', req.headers['content-type']);
    console.log('Raw req.body keys:', Object.keys(req.body));
    console.log('Raw req.body.vehicleDetails:', req.body.vehicleDetails);
    console.log('Type of req.body.vehicleDetails:', typeof req.body.vehicleDetails);
    if (req.headers['content-type']?.includes('multipart/form-data')) {
      console.log('=== FORMDATA PARSING DEBUG ===');
      console.log('Raw req.body before parsing:', req.body);
      
      try {

        const safeJsonParse = (value, fieldName) => {
          if (!value) {
            console.log(`${fieldName} is empty, returning default`);
            return fieldName === 'additionalCoverage' ? [] : fieldName === 'terms' ? {} : null;
          }
          
          if (typeof value === 'string') {
            console.log(`Parsing ${fieldName} from string:`, value);
            try {
              const parsed = JSON.parse(value);
              console.log(`Successfully parsed ${fieldName}:`, parsed);
              return parsed;
            } catch (err) {
              console.error(`Failed to parse ${fieldName}:`, err.message);
              throw new Error(`Invalid JSON format for ${fieldName}: ${err.message}`);
            }
          } else {
            console.log(`${fieldName} is already an object:`, value);
            return value;
          }
        };
        
        contractData = {
          policyId: req.body.policyId,
          policyType: req.body.policyType,
          vehicleDetails: safeJsonParse(req.body.vehicleDetails, 'vehicleDetails'),
          coverageDetails: safeJsonParse(req.body.coverageDetails, 'coverageDetails'),
          ownerDetails: safeJsonParse(req.body.ownerDetails, 'ownerDetails'),
          additionalCoverage: safeJsonParse(req.body.additionalCoverage, 'additionalCoverage'),
          terms: safeJsonParse(req.body.terms, 'terms'),
          vehicleValueConfirmation: safeJsonParse(req.body.vehicleValueConfirmation, 'vehicleValueConfirmation')
        };
        
        console.log('=== PARSED CONTRACTDATA ===');
        console.log('contractData after parsing:', contractData);
        
      } catch (parseError) {
        console.error('Error parsing FormData JSON:', parseError);
        console.error('Raw req.body that failed to parse:', req.body);
        console.error('Raw vehicleDetails that failed to parse:', req.body.vehicleDetails);
        return res.status(400).json({
          success: false,
          error_msg: 'Invalid data format in form submission: ' + parseError.message
        });
      }
    }
    console.log('=== BACKEND VEHICLE DETAILS DEBUG ===');
    console.log('Processed contractData.vehicleDetails:', contractData.vehicleDetails);
    console.log('Type of contractData.vehicleDetails:', typeof contractData.vehicleDetails);
    console.log('vehicleDetails keys:', contractData.vehicleDetails ? Object.keys(contractData.vehicleDetails) : 'null/undefined');
    console.log('=== COMPREHENSIVE VEHICLE VALIDATION ===');
    if (!contractData.vehicleDetails) {
      console.error('❌ Vehicle details is null or undefined');
      console.error('contractData keys:', Object.keys(contractData));
      console.error('Full contractData:', contractData);
      return res.status(400).json({
        success: false,
        error_msg: 'Vehicle details are missing from the request. Please ensure you fill out the vehicle information form.'
      });
    }
    if (typeof contractData.vehicleDetails !== 'object') {
      console.error('❌ Vehicle details is not an object, type:', typeof contractData.vehicleDetails);
      console.error('vehicleDetails value:', contractData.vehicleDetails);
      return res.status(400).json({
        success: false,
        error_msg: 'Vehicle details must be an object, received: ' + typeof contractData.vehicleDetails
      });
    }
    if (Array.isArray(contractData.vehicleDetails)) {
      console.error('❌ Vehicle details is an array instead of object');
      console.error('vehicleDetails array:', contractData.vehicleDetails);
      return res.status(400).json({
        success: false,
        error_msg: 'Vehicle details cannot be an array'
      });
    }
    const vehicleKeys = Object.keys(contractData.vehicleDetails);
    const vehicleValues = Object.values(contractData.vehicleDetails);
    const nonEmptyValues = vehicleValues.filter(val => val && val.toString().trim() !== '');
    
    console.log('Vehicle keys:', vehicleKeys);
    console.log('Vehicle values:', vehicleValues);
    console.log('Non-empty values:', nonEmptyValues);
    
    if (vehicleKeys.length === 0) {
      console.error('❌ Vehicle details object is empty (no keys)');
      return res.status(400).json({
        success: false,
        error_msg: 'Vehicle details object is empty. Please fill out the vehicle information form.'
      });
    }
    
    if (nonEmptyValues.length === 0) {
      console.error('❌ Vehicle details object has no non-empty values');
      console.error('All values are empty or whitespace');
      return res.status(400).json({
        success: false,
        error_msg: 'Vehicle details are empty. Please fill out the vehicle information form completely.'
      });
    }
    if (!contractData.vehicleDetails.make || !contractData.vehicleDetails.make.trim()) {
      console.error('❌ Vehicle make is missing or empty');
      console.error('make value:', contractData.vehicleDetails.make);
      return res.status(400).json({
        success: false,
        error_msg: 'Vehicle make is required. Please enter the vehicle manufacturer.'
      });
    }
    
    if (!contractData.vehicleDetails.model || !contractData.vehicleDetails.model.trim()) {
      console.error('❌ Vehicle model is missing or empty');
      console.error('model value:', contractData.vehicleDetails.model);
      return res.status(400).json({
        success: false,
        error_msg: 'Vehicle model is required. Please enter the vehicle model.'
      });
    }
    
    console.log('✅ Vehicle validation passed');
    console.log('Vehicle make:', contractData.vehicleDetails.make);
    console.log('Vehicle model:', contractData.vehicleDetails.model);

    console.log('Final contractData:', JSON.stringify(contractData, null, 2));
    console.log('==========================================');
    const uploadedFiles = {};
    if (req.files) {
      console.log('=== UPLOADED FILES DEBUG ===');
      console.log('req.files:', req.files);
      
      if (req.files.purchaseReceipt) {
        uploadedFiles.purchaseReceipt = `/uploads/contracts/${req.files.purchaseReceipt[0].filename}`;
        console.log('Purchase receipt uploaded:', uploadedFiles.purchaseReceipt);
      }
      if (req.files.ownershipCertificate) {
        uploadedFiles.ownershipCertificate = `/uploads/contracts/${req.files.ownershipCertificate[0].filename}`;
        console.log('Ownership certificate uploaded:', uploadedFiles.ownershipCertificate);
      }
      if (req.files.salesInvoice) {
        uploadedFiles.salesInvoice = `/uploads/contracts/${req.files.salesInvoice[0].filename}`;
        console.log('Sales invoice uploaded:', uploadedFiles.salesInvoice);
      }
      if (req.files.vehiclePhoto) {
        uploadedFiles.vehiclePhoto = req.files.vehiclePhoto[0].url || req.files.vehiclePhoto[0].path;
        console.log('Vehicle photo uploaded:', uploadedFiles.vehiclePhoto);
      }
    }
    
    const {
      policyId,
      policyType,
      vehicleDetails,
      coverageDetails,
      ownerDetails,
      additionalCoverage,
      terms,
      vehicleValueConfirmation
    } = contractData;
    let generatedPolicyId = 'auto-generated-policy';
    if (coverageDetails?.type === 'comprehensive') {
      generatedPolicyId = 'comprehensive-auto-policy';
    } else if (coverageDetails?.type === 'third-party') {
      generatedPolicyId = 'third-party-auto-policy';
    } else if (coverageDetails?.type === 'collision') {
      generatedPolicyId = 'collision-auto-policy';
    }
    contractData.policyId = generatedPolicyId;
    console.log('✅ Auto-generated policy ID:', generatedPolicyId, 'based on coverage type:', coverageDetails?.type);
    console.log('🚗 Vehicle Details received:', vehicleDetails);
    console.log('🚗 Vehicle Details type:', typeof vehicleDetails);
    console.log('🚗 Make:', vehicleDetails?.make);
    console.log('🚗 Model:', vehicleDetails?.model);
    console.log('🚗 All vehicle keys:', vehicleDetails ? Object.keys(vehicleDetails) : 'null');
    if (!vehicleDetails) {
      console.error('❌ Vehicle details object is missing');
      return res.status(400).json({
        success: false,
        error_msg: 'Vehicle details are required but missing from request'
      });
    }

    if (!vehicleDetails.make || vehicleDetails.make.trim() === '') {
      console.error('❌ Vehicle make is missing or empty:', vehicleDetails.make);
      return res.status(400).json({
        success: false,
        error_msg: 'Vehicle make is required'
      });
    }

    if (!vehicleDetails.model || vehicleDetails.model.trim() === '') {
      console.error('❌ Vehicle model is missing or empty:', vehicleDetails.model);
      return res.status(400).json({
        success: false,
        error_msg: 'Vehicle model is required'
      });
    }

    if (!ownerDetails || !ownerDetails.fullName) {
      return res.status(400).json({
        success: false,
        error_msg: 'Owner details (full name) are required'
      });
    }
    
    // Professional validation: Manufacturer year and Purchase year
    if (vehicleDetails.manufacturerYear) {
      const manufacturerYear = Number(vehicleDetails.manufacturerYear);
      const currentYear = new Date().getFullYear();
      
      if (isNaN(manufacturerYear)) {
        return res.status(400).json({
          success: false,
          error_msg: 'Manufacturer year must be a valid number'
        });
      }
      
      if (manufacturerYear < 1990) {
        return res.status(400).json({
          success: false,
          error_msg: 'Manufacturer year cannot be before 1990'
        });
      }
      
      if (manufacturerYear > currentYear + 1) {
        return res.status(400).json({
          success: false,
          error_msg: `Manufacturer year cannot be after ${currentYear + 1}`
        });
      }
    }
    
    if (vehicleDetails.purchaseYear) {
      const purchaseYear = Number(vehicleDetails.purchaseYear);
      const currentYear = new Date().getFullYear();
      
      if (isNaN(purchaseYear)) {
        return res.status(400).json({
          success: false,
          error_msg: 'Purchase year must be a valid number'
        });
      }
      
      if (purchaseYear < 1990) {
        return res.status(400).json({
          success: false,
          error_msg: 'Purchase year cannot be before 1990'
        });
      }
      
      if (purchaseYear > currentYear) {
        return res.status(400).json({
          success: false,
          error_msg: `Purchase year cannot be after ${currentYear}`
        });
      }
    }
    
    // Critical cross-field validation: Purchase year cannot be before manufacturer year
    if (vehicleDetails.manufacturerYear && vehicleDetails.purchaseYear) {
      const manufacturerYear = Number(vehicleDetails.manufacturerYear);
      const purchaseYear = Number(vehicleDetails.purchaseYear);
      
      if (!isNaN(manufacturerYear) && !isNaN(purchaseYear) && purchaseYear < manufacturerYear) {
        console.error(`❌ Purchase year (${purchaseYear}) is before manufacturer year (${manufacturerYear})`);
        return res.status(400).json({
          success: false,
          error_msg: `Invalid vehicle years: Purchase year (${purchaseYear}) cannot be before manufacturer year (${manufacturerYear}). A vehicle cannot be purchased before it was manufactured. Please verify the years and try again.`
        });
      }
    }
    const contractCount = await Contract.countDocuments();
    const contractNumber = `CT-${Date.now()}-${String(contractCount + 1).padStart(4, '0')}`;

    // Add vehiclePhoto to vehicleDetails if uploaded
    if (uploadedFiles.vehiclePhoto) {
      vehicleDetails.vehiclePhoto = uploadedFiles.vehiclePhoto;
    }

    const newContract = new Contract({
      customerId: req.user._id,
      policyId,
      contractNumber,
      vehicleDetails,
      coverageDetails,
      ownerDetails,
      additionalCoverage: additionalCoverage || [],
      terms: terms || {},
      vehicleValueConfirmation: vehicleValueConfirmation || {
        customerEstimate: coverageDetails?.estimatedValue || 0,
        status: 'pending_staff_review'
      },
      policyType: coverageDetails?.type || 'comprehensive',
      status: 'pending_review',
      createdBy: req.user._id,

      documents: uploadedFiles,

      premiumCalculation: {
        vehicleValue: parseFloat(coverageDetails?.estimatedValue) || 0,
        annualPremiumPercentage: 0,
        annualPremiumAmount: 0,
        coverageDetails: {
          thirdPartyLiability: 0,
          comprehensiveCoverage: 0,
          personalAccident: 0,
          medicalExpenses: 0
        },
        breakdown: {
          basePremium: 0,
          taxes: 0,
          fees: 0,
          total: 0
        }
      },
      paymentStatus: 'unpaid'
    });

    await newContract.save();
    await NotificationService.notifyStaff({
      type: 'new_contract_application',
      title: 'New Contract Application',
      message: `New insurance contract application received from ${ownerDetails.fullName}`,
      contractId: newContract._id,
      customerId: req.user._id
    });

    res.status(201).json({
      success: true,
      data: newContract,
      message: 'Contract application submitted successfully'
    });
  } catch (error) {
    console.error('Error submitting contract application:', error);
    if (error.name === 'ValidationError') {
      const validationErrors = Object.values(error.errors).map(err => err.message);
      return res.status(400).json({
        success: false,
        error_msg: 'Validation failed: ' + validationErrors.join(', ')
      });
    }
    if (error.code === 11000) {
      return res.status(400).json({
        success: false,
        error_msg: 'A contract with this information already exists'
      });
    }
    
    res.status(500).json({
      success: false,
      error_msg: 'Failed to submit contract application. Please check your information and try again.',
      details: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});
router.post('/contracts/:contractId/request-recalculation', authMiddleware, async (req, res) => {
  try {
    const { reason } = req.body;
    const contract = await Contract.findOne({
      _id: req.params.contractId,
      customerId: req.user._id
    });

    if (!contract) {
      return res.status(404).json({
        success: false,
        error_msg: 'Contract not found'
      });
    }
    contract.recalculationRequests = contract.recalculationRequests || [];
    contract.recalculationRequests.push({
      requestedAt: new Date(),
      reason: reason || 'Customer requested recalculation',
      status: 'pending'
    });

    await contract.save();
    await NotificationService.notifyStaff({
      type: 'recalculation_request',
      title: 'Premium Recalculation Request',
      message: `Customer ${req.user.fullName} requested premium recalculation for contract ${contract.contractNumber}`,
      contractId: contract._id,
      customerId: req.user._id
    });

    res.json({
      success: true,
      message: 'Recalculation request submitted successfully'
    });
  } catch (error) {
    console.error('Error requesting recalculation:', error);
    res.status(500).json({
      success: false,
      error_msg: 'Failed to submit recalculation request'
    });
  }
});
router.post('/contracts/:contractId/contact-staff', authMiddleware, async (req, res) => {
  try {
    const { message, subject } = req.body;
    const contract = await Contract.findOne({
      _id: req.params.contractId,
      customerId: req.user._id
    });

    if (!contract) {
      return res.status(404).json({
        success: false,
        error_msg: 'Contract not found'
      });
    }
    contract.communications = contract.communications || [];
    contract.communications.push({
      from: 'customer',
      fromUser: req.user._id,
      subject: subject || 'Customer Inquiry',
      message,
      timestamp: new Date(),
      read: false
    });

    await contract.save();
    await NotificationService.notifyStaff({
      type: 'customer_message',
      title: 'Customer Message',
      message: `Customer ${req.user.fullName} sent a message about contract ${contract.contractNumber}`,
      contractId: contract._id,
      customerId: req.user._id
    });

    res.json({
      success: true,
      message: 'Message sent to staff successfully'
    });
  } catch (error) {
    console.error('Error sending message to staff:', error);
    res.status(500).json({
      success: false,
      error_msg: 'Failed to send message'
    });
  }
});
router.get('/contracts/:contractId/communications', authMiddleware, async (req, res) => {
  try {
    const contract = await Contract.findOne({
      _id: req.params.contractId,
      customerId: req.user._id
    })
      .populate('communications.fromUser', 'fullName email role');

    if (!contract) {
      return res.status(404).json({
        success: false,
        error_msg: 'Contract not found'
      });
    }

    res.json({
      success: true,
      data: contract.communications || []
    });
  } catch (error) {
    console.error('Error fetching communications:', error);
    res.status(500).json({
      success: false,
      error_msg: 'Failed to fetch communications'
    });
  }
});
router.post('/contracts/:contractId/payment', authMiddleware, async (req, res) => {
  try {
    const { paymentMethod, amount, paymentData } = req.body;
    const contract = await Contract.findOne({
      _id: req.params.contractId,
      customerId: req.user._id
    });

    if (!contract) {
      return res.status(404).json({
        success: false,
        error_msg: 'Contract not found'
      });
    }

    if (contract.status !== 'pending_payment') {
      return res.status(400).json({
        success: false,
        error_msg: 'Contract is not pending payment'
      });
    }
    contract.paymentStatus = 'paid';
    contract.status = 'payment_completed';
    contract.paymentDate = new Date();
    contract.paymentMethod = paymentMethod;
    contract.paymentReference = paymentData.reference;
    contract.paidAmount = amount;
    contract.payments = contract.payments || [];
    contract.payments.push({
      amount,
      method: paymentMethod,
      reference: paymentData.reference,
      timestamp: new Date(),
      status: 'completed'
    });
    contract.notifications = contract.notifications || [];
    contract.notifications.push({
      type: 'payment_received',
      message: `Payment of ${amount} ETB received successfully. Your insurance policy is now active.`,
      sentAt: new Date(),
      data: {
        amount,
        paymentMethod,
        reference: paymentData.reference
      }
    });

    await contract.save();

    res.json({
      success: true,
      data: contract,
      message: 'Payment processed successfully'
    });
  } catch (error) {
    console.error('Error processing payment:', error);
    res.status(500).json({
      success: false,
      error_msg: 'Failed to process payment'
    });
  }
});

export default router;

router.put('/contracts/:contractId/respond-vehicle-value', authMiddleware, async (req, res) => {
  try {
    const { response, customerResponse } = req.body;
    
    const contract = await Contract.findOne({
      _id: req.params.contractId,
      customerId: req.user._id
    });

    if (!contract) {
      return res.status(404).json({
        success: false,
        error_msg: 'Contract not found'
      });
    }

    if (contract.vehicleValueConfirmation.status !== 'staff_adjusted') {
      return res.status(400).json({
        success: false,
        error_msg: 'No staff adjustment pending for this contract'
      });
    }

    if (response === 'accept') {

      contract.vehicleValueConfirmation.finalValue = contract.vehicleValueConfirmation.staffAdjustment;
      contract.vehicleValueConfirmation.status = 'customer_confirmed';
      contract.vehicleValueConfirmation.customerResponse = customerResponse || 'Customer accepted staff adjustment';
      contract.vehicleValueConfirmation.confirmedBy = req.user._id;
      contract.vehicleValueConfirmation.confirmedAt = new Date();
    } else if (response === 'dispute') {

      contract.vehicleValueConfirmation.status = 'disputed';
      contract.vehicleValueConfirmation.customerResponse = customerResponse || 'Customer disputed staff adjustment';
    }

    await contract.save();

    res.status(200).json({
      success: true,
      data: contract,
      message: response === 'accept' ? 'Vehicle value accepted' : 'Vehicle value disputed. Staff will review.'
    });

  } catch (error) {
    console.error('Error responding to vehicle value adjustment:', error);
    res.status(500).json({
      success: false,
      error_msg: 'Failed to respond to vehicle value adjustment'
    });
  }
});

// Customer accident endpoints
router.get('/accidents', authMiddleware, async (req, res) => {
  try {
    const customerId = req.user._id;
    const { 
      page = 1, 
      limit = 10, 
      search = '', 
      status = 'all' 
    } = req.query;

    const skip = (parseInt(page) - 1) * parseInt(limit);
    
    // Build query for accident reports
    let accidentQuery = { customerId };
    if (status !== 'all') {
      accidentQuery.status = status;
    }
    if (search) {
      accidentQuery.$or = [
        { reportNumber: { $regex: search, $options: 'i' } },
        { 'location.address': { $regex: search, $options: 'i' } },
        { 'insuredVehicle.make': { $regex: search, $options: 'i' } },
        { 'insuredVehicle.model': { $regex: search, $options: 'i' } },
        { 'insuredVehicle.registrationNumber': { $regex: search, $options: 'i' } }
      ];
    }

    // Build query for claims
    let claimQuery = { customerId };
    if (status !== 'all') {
      claimQuery.status = status;
    }
    if (search) {
      claimQuery.$or = [
        { claimNumber: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } },
        { 'location.address': { $regex: search, $options: 'i' } }
      ];
    }

    // Fetch accident reports and claims in parallel
    const [accidentReports, claims, totalAccidentReports, totalClaims] = await Promise.all([
      AccidentReport.find(accidentQuery)
        .populate('customerId', 'fullName email phone')
        .populate('policyId', 'title policyNumber')
        .populate('workflow.assignedAdjustor', 'fullName email')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(parseInt(limit)),
      
      Claim.find(claimQuery)
        .populate('policyId', 'title policyNumber')
        .populate('assignedTo', 'fullName email')
        .populate('reviewedBy', 'fullName email')
        .populate('approvedBy', 'fullName email')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(parseInt(limit)),
      
      AccidentReport.countDocuments(accidentQuery),
      Claim.countDocuments(claimQuery)
    ]);

    // Normalize data structure for frontend
    const normalizedAccidents = accidentReports.map(report => ({
      _id: report._id,
      type: 'accident_report',
      reportNumber: report.reportNumber,
      claimNumber: null,
      status: report.status,
      date: report.incidentDate,
      incidentDate: report.incidentDate,
      incidentTime: report.incidentTime,
      locationText: report.location?.address || 'Unknown Location',
      location: report.location,
      description: report.incident?.description || report.accidentDetails?.howDidAccidentHappen || 'No description provided',
      vehicleMake: report.insuredVehicle?.make || report.primaryVehicle?.make,
      vehicleModel: report.insuredVehicle?.model || report.primaryVehicle?.model,
      vehiclePlate: report.insuredVehicle?.registrationNumber || report.primaryVehicle?.plateNumber,
      vehicleYear: report.insuredVehicle?.yearOfManufacture || report.primaryVehicle?.year,
      vehicleColor: report.insuredVehicle?.color || report.primaryVehicle?.color,
      estimatedDamage: report.damage?.estimatedCost || report.assessment?.estimatedClaimAmount,
      severity: report.damage?.severity,
      evidenceCount: report.evidence ? 
        (report.evidence.photos?.length || 0) + 
        (report.evidence.videos?.length || 0) + 
        (report.evidence.documents?.length || 0) + 
        (report.evidence.audioRecordings?.length || 0) : 0,
      evidence: report.evidence,
      submittedAt: report.workflow?.submittedAt || report.createdAt,
      reportDate: report.reportDate,
      adminWork: {
        assignedTo: report.workflow?.assignedAdjustor?.fullName,
        lastUpdated: report.updatedAt,
        priority: report.workflow?.priority || 'medium',
        reviewedBy: null,
        reviewedAt: report.workflow?.reviewedAt,
        approvedBy: null,
        approvedAt: report.workflow?.approvedAt,
        rejectedBy: null,
        rejectedAt: null,
        rejectionReason: null,
        adminNotes: report.assessment?.adjustorNotes || report.communications
          ?.filter(comm => comm.type === 'system_note')
          ?.map(comm => comm.content)
          ?.join('; ')
      },
      policyHolder: report.policyHolder,
      insuredVehicle: report.insuredVehicle,
      driverDetails: report.driverDetails,
      damage: report.damage,
      createdAt: report.createdAt,
      updatedAt: report.updatedAt
    }));

    const normalizedClaims = claims.map(claim => ({
      _id: claim._id,
      type: 'claim',
      reportNumber: null,
      claimNumber: claim.claimNumber,
      status: claim.status,
      date: claim.incidentDate,
      incidentDate: claim.incidentDate,
      incidentTime: null,
      locationText: claim.location?.address || 'Unknown Location',
      location: claim.location,
      description: claim.description,
      vehicleMake: null,
      vehicleModel: null,
      vehiclePlate: null,
      vehicleYear: null,
      vehicleColor: null,
      estimatedDamage: claim.estimatedAmount,
      severity: null,
      evidenceCount: claim.documents?.length || 0,
      evidence: {
        photos: claim.documents?.filter(doc => doc.type === 'photos') || [],
        videos: [],
        documents: claim.documents?.filter(doc => doc.type !== 'photos') || [],
        audioRecordings: []
      },
      submittedAt: claim.reportedDate,
      reportDate: claim.reportedDate,
      adminWork: {
        assignedTo: claim.assignedTo?.fullName,
        lastUpdated: claim.updatedAt,
        priority: claim.priority || 'medium',
        reviewedBy: claim.reviewedBy?.fullName,
        reviewedAt: claim.reviewedAt,
        approvedBy: claim.approvedBy?.fullName,
        approvedAt: claim.approvedAt,
        rejectedBy: claim.status === 'rejected' ? claim.reviewedBy?.fullName : null,
        rejectedAt: claim.status === 'rejected' ? claim.reviewedAt : null,
        rejectionReason: claim.rejectionReason,
        adminNotes: claim.investigationNotes
          ?.filter(note => !note.isInternal)
          ?.map(note => note.note)
          ?.join('; ')
      },
      policyHolder: null,
      insuredVehicle: null,
      driverDetails: null,
      damage: null,
      createdAt: claim.createdAt,
      updatedAt: claim.updatedAt
    }));

    // Combine and sort all accidents
    const allAccidents = [...normalizedAccidents, ...normalizedClaims]
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
      .slice(0, parseInt(limit));

    // Calculate statistics
    const totalAccidents = totalAccidentReports + totalClaims;
    const totalPages = Math.ceil(totalAccidents / parseInt(limit));

    // Get status statistics
    const [accidentStatusStats, claimStatusStats] = await Promise.all([
      AccidentReport.aggregate([
        { $match: { customerId } },
        { $group: { _id: '$status', count: { $sum: 1 } } }
      ]),
      Claim.aggregate([
        { $match: { customerId } },
        { $group: { _id: '$status', count: { $sum: 1 } } }
      ])
    ]);

    const statusStats = {};
    [...accidentStatusStats, ...claimStatusStats].forEach(stat => {
      statusStats[stat._id] = (statusStats[stat._id] || 0) + stat.count;
    });

    // Calculate recent activity (last 7 days)
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
    
    const [recentAccidentReports, recentClaims] = await Promise.all([
      AccidentReport.countDocuments({ 
        customerId, 
        updatedAt: { $gte: sevenDaysAgo } 
      }),
      Claim.countDocuments({ 
        customerId, 
        updatedAt: { $gte: sevenDaysAgo } 
      })
    ]);

    const recentActivity = recentAccidentReports + recentClaims;

    res.json({
      success: true,
      data: {
        accidents: allAccidents,
        totalPages,
        currentPage: parseInt(page),
        stats: {
          total: totalAccidents,
          byStatus: statusStats,
          recentActivity
        }
      }
    });

  } catch (error) {
    console.error('Error fetching customer accidents:', error);
    res.status(500).json({
      success: false,
      error_msg: 'Failed to fetch your accident reports',
      details: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

router.get('/accidents/:id', authMiddleware, async (req, res) => {
  try {
    const customerId = req.user._id;
    const accidentId = req.params.id;

    // Try to find in AccidentReport first
    let accident = await AccidentReport.findOne({ 
      _id: accidentId, 
      customerId 
    })
      .populate('customerId', 'fullName email phone')
      .populate('policyId', 'title policyNumber')
      .populate('workflow.assignedAdjustor', 'fullName email phone')
      .populate('communications.userId', 'fullName email role');

    let isAccidentReport = true;

    // If not found, try Claim
    if (!accident) {
      accident = await Claim.findOne({ 
        _id: accidentId, 
        customerId 
      })
        .populate('policyId', 'title policyNumber')
        .populate('assignedTo', 'fullName email phone')
        .populate('reviewedBy', 'fullName email phone')
        .populate('approvedBy', 'fullName email phone');
      
      isAccidentReport = false;
    }

    if (!accident) {
      return res.status(404).json({
        success: false,
        error_msg: 'Accident report not found'
      });
    }

    // Normalize the accident data
    let normalizedAccident;
    
    if (isAccidentReport) {
      // Process evidence files to include proper URLs
      const processedEvidence = {
        photos: accident.evidence?.photos?.map(photo => ({
          ...photo,
          url: photo.path ? `/uploads/accidents/${photo.filename}` : null,
          displayName: photo.originalName || photo.filename
        })) || [],
        videos: accident.evidence?.videos?.map(video => ({
          ...video,
          url: video.path ? `/uploads/accidents/${video.filename}` : null,
          displayName: video.originalName || video.filename
        })) || [],
        documents: accident.evidence?.documents?.map(doc => ({
          ...doc,
          url: doc.path ? `/uploads/accidents/${doc.filename}` : null,
          displayName: doc.originalName || doc.filename
        })) || [],
        audioRecordings: accident.evidence?.audioRecordings?.map(audio => ({
          ...audio,
          url: audio.path ? `/uploads/accidents/${audio.filename}` : null,
          displayName: audio.originalName || audio.filename
        })) || []
      };

      normalizedAccident = {
        _id: accident._id,
        type: 'accident_report',
        reportNumber: accident.reportNumber,
        claimNumber: null,
        status: accident.status,
        date: accident.incidentDate,
        incidentDate: accident.incidentDate,
        incidentTime: accident.incidentTime,
        locationText: accident.location?.address || 'Unknown Location',
        location: accident.location,
        description: accident.incident?.description || accident.accidentDetails?.howDidAccidentHappen || 'No description provided',
        vehicleMake: accident.insuredVehicle?.make || accident.primaryVehicle?.make,
        vehicleModel: accident.insuredVehicle?.model || accident.primaryVehicle?.model,
        vehiclePlate: accident.insuredVehicle?.registrationNumber || accident.primaryVehicle?.plateNumber,
        vehicleYear: accident.insuredVehicle?.yearOfManufacture || accident.primaryVehicle?.year,
        vehicleColor: accident.insuredVehicle?.color || accident.primaryVehicle?.color,
        estimatedDamage: accident.damage?.estimatedCost || accident.assessment?.estimatedClaimAmount,
        severity: accident.damage?.severity,
        evidence: processedEvidence,
        submittedAt: accident.workflow?.submittedAt || accident.createdAt,
        reportDate: accident.reportDate,
        adminWork: {
          assignedTo: accident.workflow?.assignedAdjustor?.fullName,
          lastUpdated: accident.updatedAt,
          priority: accident.workflow?.priority || 'medium',
          reviewedBy: null,
          reviewedAt: accident.workflow?.reviewedAt,
          approvedBy: null,
          approvedAt: accident.workflow?.approvedAt,
          rejectedBy: null,
          rejectedAt: null,
          rejectionReason: null,
          adminNotes: accident.assessment?.adjustorNotes || accident.communications
            ?.filter(comm => comm.type === 'system_note' && !comm.isInternal)
            ?.map(comm => comm.content)
            ?.join('; ')
        },
        policyHolder: accident.policyHolder,
        insuredVehicle: accident.insuredVehicle,
        driverDetails: accident.driverDetails,
        damage: accident.damage,
        weather: accident.weather,
        police: accident.police,
        witnesses: accident.witnesses,
        thirdParties: accident.thirdParties,
        injuries: accident.injuries,
        assessment: accident.assessment,
        createdAt: accident.createdAt,
        updatedAt: accident.updatedAt
      };
    } else {
      // Process claim documents
      const processedEvidence = {
        photos: accident.documents?.filter(doc => doc.type === 'photos').map(doc => ({
          filename: doc.filename,
          url: doc.url,
          displayName: doc.originalName || doc.filename,
          uploadDate: doc.uploadedAt
        })) || [],
        videos: [],
        documents: accident.documents?.filter(doc => doc.type !== 'photos').map(doc => ({
          filename: doc.filename,
          url: doc.url,
          displayName: doc.originalName || doc.filename,
          uploadDate: doc.uploadedAt,
          documentType: doc.type
        })) || [],
        audioRecordings: []
      };

      normalizedAccident = {
        _id: accident._id,
        type: 'claim',
        reportNumber: null,
        claimNumber: accident.claimNumber,
        status: accident.status,
        date: accident.incidentDate,
        incidentDate: accident.incidentDate,
        incidentTime: null,
        locationText: accident.location?.address || 'Unknown Location',
        location: accident.location,
        description: accident.description,
        vehicleMake: null,
        vehicleModel: null,
        vehiclePlate: null,
        vehicleYear: null,
        vehicleColor: null,
        estimatedDamage: accident.estimatedAmount,
        severity: null,
        evidence: processedEvidence,
        submittedAt: accident.reportedDate,
        reportDate: accident.reportedDate,
        adminWork: {
          assignedTo: accident.assignedTo?.fullName,
          lastUpdated: accident.updatedAt,
          priority: accident.priority || 'medium',
          reviewedBy: accident.reviewedBy?.fullName,
          reviewedAt: accident.reviewedAt,
          approvedBy: accident.approvedBy?.fullName,
          approvedAt: accident.approvedAt,
          rejectedBy: accident.status === 'rejected' ? accident.reviewedBy?.fullName : null,
          rejectedAt: accident.status === 'rejected' ? accident.reviewedAt : null,
          rejectionReason: accident.rejectionReason,
          adminNotes: accident.investigationNotes
            ?.filter(note => !note.isInternal)
            ?.map(note => note.note)
            ?.join('; ')
        },
        policyHolder: null,
        insuredVehicle: null,
        driverDetails: null,
        damage: null,
        thirdPartyInfo: accident.thirdPartyInfo,
        policeReport: accident.policeReport,
        witnesses: accident.witnesses,
        timeline: accident.timeline,
        createdAt: accident.createdAt,
        updatedAt: accident.updatedAt
      };
    }

    res.json({
      success: true,
      data: {
        accident: normalizedAccident
      }
    });

  } catch (error) {
    console.error('Error fetching accident details:', error);
    res.status(500).json({
      success: false,
      error_msg: 'Failed to fetch accident details',
      details: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

import complaintRoutes from './complaintRoutes.js';
router.use('/complaints', complaintRoutes);