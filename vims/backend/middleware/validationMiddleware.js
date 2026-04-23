import { body, validationResult } from 'express-validator';
export const handleValidationErrors = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      message: 'Validation failed',
      errors: errors.array()
    });
  }
  next();
};
export const validatePayment = [
  body('policyId')
    .notEmpty()
    .withMessage('Policy ID is required')
    .isMongoId()
    .withMessage('Invalid policy ID format'),
  
  body('amount')
    .notEmpty()
    .withMessage('Amount is required')
    .isFloat({ min: 0.01 })
    .withMessage('Amount must be greater than 0'),
  
  body('paymentMethod')
    .notEmpty()
    .withMessage('Payment method is required')
    .isIn(['credit_card', 'debit_card', 'bank_transfer', 'mobile_money', 'cash', 'check'])
    .withMessage('Invalid payment method'),
  
  body('paymentType')
    .optional()
    .isIn(['premium', 'renewal', 'installment', 'penalty'])
    .withMessage('Invalid payment type'),
  
  body('currency')
    .optional()
    .isIn(['USD', 'ETB', 'EUR'])
    .withMessage('Invalid currency'),
  
  body('description')
    .optional()
    .isLength({ max: 500 })
    .withMessage('Description must not exceed 500 characters'),
  
  body('dueDate')
    .optional()
    .isISO8601()
    .withMessage('Invalid due date format'),
  
  handleValidationErrors
];
export const validatePaymentProcess = [
  body('status')
    .notEmpty()
    .withMessage('Status is required')
    .isIn(['completed', 'failed', 'processing'])
    .withMessage('Invalid status'),
  
  body('gatewayTransactionId')
    .optional()
    .isString()
    .withMessage('Gateway transaction ID must be a string'),
  
  body('failureReason')
    .if(body('status').equals('failed'))
    .notEmpty()
    .withMessage('Failure reason is required when status is failed')
    .isLength({ max: 500 })
    .withMessage('Failure reason must not exceed 500 characters'),
  
  handleValidationErrors
];
export const validatePayout = [
  body('claimId')
    .notEmpty()
    .withMessage('Claim ID is required')
    .isMongoId()
    .withMessage('Invalid claim ID format'),
  
  body('amount')
    .notEmpty()
    .withMessage('Amount is required')
    .isFloat({ min: 0.01 })
    .withMessage('Amount must be greater than 0'),
  
  body('paymentMethod')
    .notEmpty()
    .withMessage('Payment method is required')
    .isIn(['bank_transfer', 'check', 'mobile_money', 'cash', 'digital_wallet'])
    .withMessage('Invalid payment method'),
  
  body('payoutType')
    .optional()
    .isIn(['claim_settlement', 'partial_payment', 'deductible_refund', 'premium_refund', 'compensation'])
    .withMessage('Invalid payout type'),
  
  body('currency')
    .optional()
    .isIn(['USD', 'ETB', 'EUR'])
    .withMessage('Invalid currency'),
  
  body('description')
    .optional()
    .isLength({ max: 1000 })
    .withMessage('Description must not exceed 1000 characters'),
  
  body('bankDetails.accountNumber')
    .if(body('paymentMethod').equals('bank_transfer'))
    .notEmpty()
    .withMessage('Account number is required for bank transfers'),
  
  body('bankDetails.accountName')
    .if(body('paymentMethod').equals('bank_transfer'))
    .notEmpty()
    .withMessage('Account name is required for bank transfers'),
  
  body('bankDetails.bankName')
    .if(body('paymentMethod').equals('bank_transfer'))
    .notEmpty()
    .withMessage('Bank name is required for bank transfers'),
  
  body('taxDeductions.amount')
    .optional()
    .isFloat({ min: 0 })
    .withMessage('Tax deduction amount must be non-negative'),
  
  body('taxDeductions.percentage')
    .optional()
    .isFloat({ min: 0, max: 100 })
    .withMessage('Tax deduction percentage must be between 0 and 100'),
  
  handleValidationErrors
];
export const validatePayoutApproval = [
  body('comments')
    .optional()
    .isLength({ max: 1000 })
    .withMessage('Comments must not exceed 1000 characters'),
  
  handleValidationErrors
];
export const validateClaim = [
  body('policyId')
    .notEmpty()
    .withMessage('Policy ID is required')
    .isMongoId()
    .withMessage('Invalid policy ID format'),
  
  body('type')
    .notEmpty()
    .withMessage('Claim type is required')
    .isIn(['accident', 'theft', 'fire', 'flood', 'vandalism', 'collision', 'comprehensive', 'third_party'])
    .withMessage('Invalid claim type'),
  
  body('incidentDate')
    .notEmpty()
    .withMessage('Incident date is required')
    .isISO8601()
    .withMessage('Invalid incident date format'),
  
  body('description')
    .notEmpty()
    .withMessage('Description is required')
    .isLength({ min: 10, max: 2000 })
    .withMessage('Description must be between 10 and 2000 characters'),
  
  body('estimatedAmount')
    .notEmpty()
    .withMessage('Estimated amount is required')
    .isFloat({ min: 0.01 })
    .withMessage('Estimated amount must be greater than 0'),
  
  body('location.address')
    .optional()
    .isLength({ max: 200 })
    .withMessage('Address must not exceed 200 characters'),
  
  body('location.city')
    .optional()
    .isLength({ max: 100 })
    .withMessage('City must not exceed 100 characters'),
  
  body('priority')
    .optional()
    .isIn(['low', 'medium', 'high', 'urgent'])
    .withMessage('Invalid priority level'),
  
  handleValidationErrors
];
export const validateClaimApproval = [
  body('approvedAmount')
    .notEmpty()
    .withMessage('Approved amount is required')
    .isFloat({ min: 0.01 })
    .withMessage('Approved amount must be greater than 0'),
  
  body('comments')
    .optional()
    .isLength({ max: 1000 })
    .withMessage('Comments must not exceed 1000 characters'),
  
  handleValidationErrors
];
export const validateUserRegistration = [
  body('name')
    .notEmpty()
    .withMessage('Name is required')
    .isLength({ min: 2, max: 50 })
    .withMessage('Name must be between 2 and 50 characters'),
  
  body('email')
    .notEmpty()
    .withMessage('Email is required')
    .isEmail()
    .withMessage('Please provide a valid email')
    .normalizeEmail(),
  
  body('password')
    .notEmpty()
    .withMessage('Password is required')
    .isLength({ min: 6 })
    .withMessage('Password must be at least 6 characters long')
    .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/)
    .withMessage('Password must contain at least one uppercase letter, one lowercase letter, and one number'),
  
  body('phone')
    .optional()
    .isMobilePhone()
    .withMessage('Please provide a valid phone number'),
  
  body('role')
    .optional()
    .isIn(['customer', 'staff', 'admin'])
    .withMessage('Invalid role'),
  
  handleValidationErrors
];
export const validateUserLogin = [
  body('email')
    .notEmpty()
    .withMessage('Email is required')
    .isEmail()
    .withMessage('Please provide a valid email')
    .normalizeEmail(),
  
  body('password')
    .notEmpty()
    .withMessage('Password is required'),
  
  handleValidationErrors
];
export const validatePolicy = [
  body('title')
    .notEmpty()
    .withMessage('Policy title is required')
    .isLength({ min: 5, max: 100 })
    .withMessage('Policy title must be between 5 and 100 characters'),
  
  body('category')
    .notEmpty()
    .withMessage('Policy category is required')
    .isIn(['Private Car', 'Commercial Vehicle', 'Motorcycle', 'Third Party'])
    .withMessage('Invalid policy category'),
  
  body('premium')
    .notEmpty()
    .withMessage('Premium is required')
    .isFloat({ min: 0.01 })
    .withMessage('Premium must be greater than 0'),
  
  body('description')
    .optional()
    .isLength({ max: 1000 })
    .withMessage('Description must not exceed 1000 characters'),
  
  body('coverageType')
    .optional()
    .isIn(['comprehensive', 'third_party', 'collision'])
    .withMessage('Invalid coverage type'),
  
  handleValidationErrors
];
export const validateAccidentReport = (req, res, next) => {
  try {
    const { reportData } = req.body;
    
    if (!reportData) {
      return res.status(400).json({
        success: false,
        message: 'Report data is required'
      });
    }
    
    const data = JSON.parse(reportData);
    const errors = [];
    if (!data.reportedBy) {
      errors.push('Reporter name is required');
    }
    
    if (!data.incidentDate) {
      errors.push('Incident date is required');
    } else {

      const incidentDate = new Date(data.incidentDate);
      const currentDate = new Date();
      const daysDifference = Math.floor((currentDate - incidentDate) / (1000 * 60 * 60 * 24));
      
      if (daysDifference > 7) {
        errors.push('Accident must be reported within 7 days of occurrence. This incident occurred more than 7 days ago and cannot be reported.');
      }
      
      if (incidentDate > currentDate) {
        errors.push('Incident date cannot be in the future');
      }
      
      if (isNaN(incidentDate.getTime())) {
        errors.push('Invalid incident date format');
      }
    }
    
    if (!data.incidentTime) {
      errors.push('Incident time is required');
    }
    
    if (!data.location?.address) {
      errors.push('Incident location is required');
    }
    const validIncidentTypes = [
      'rear_end_collision', 'head_on_collision', 'side_impact_collision',
      'multi_vehicle_collision', 'single_vehicle_accident', 'rollover_accident',
      'hit_and_run', 'parking_lot_incident', 'intersection_accident',
      'highway_accident', 'weather_related_accident', 'animal_collision',
      'pedestrian_accident', 'bicycle_accident', 'motorcycle_accident',
      'commercial_vehicle_accident', 'construction_zone_accident', 'other'
    ];
    
    if (data.incident?.type && !validIncidentTypes.includes(data.incident.type)) {
      errors.push('Invalid incident type');
    }
    const validSeverities = ['minor', 'moderate', 'major', 'total_loss'];
    if (data.damage?.severity && !validSeverities.includes(data.damage.severity)) {
      errors.push('Invalid damage severity');
    }
    const validStatuses = ['draft', 'submitted', 'under_review', 'approved', 'rejected', 'closed'];
    if (data.status && !validStatuses.includes(data.status)) {
      errors.push('Invalid report status');
    }
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    
    if (data.thirdParties) {
      data.thirdParties.forEach((party, index) => {
        if (party.email && !emailRegex.test(party.email)) {
          errors.push(`Invalid email format for third party ${index + 1}`);
        }
      });
    }
    
    if (data.witnesses) {
      data.witnesses.forEach((witness, index) => {
        if (witness.email && !emailRegex.test(witness.email)) {
          errors.push(`Invalid email format for witness ${index + 1}`);
        }
      });
    }
    if (data.damage?.estimatedCost && (isNaN(data.damage.estimatedCost) || data.damage.estimatedCost < 0)) {
      errors.push('Estimated cost must be a valid positive number');
    }
    
    if (data.assessment?.liabilityPercentage) {
      const percentage = parseFloat(data.assessment.liabilityPercentage);
      if (isNaN(percentage) || percentage < 0 || percentage > 100) {
        errors.push('Liability percentage must be between 0 and 100');
      }
    }
    
    if (errors.length > 0) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors
      });
    }
    
    next();
  } catch (error) {
    return res.status(400).json({
      success: false,
      message: 'Invalid report data format',
      error: error.message
    });
  }
};
export const validatePaymentInitialization = [
  body('contractId')
    .notEmpty()
    .withMessage('Contract ID is required')
    .isMongoId()
    .withMessage('Invalid contract ID format'),
  
  body('amount')
    .notEmpty()
    .withMessage('Amount is required')
    .isFloat({ min: 1 })
    .withMessage('Amount must be at least 1 ETB'),
  
  body('description')
    .optional()
    .isLength({ max: 200 })
    .withMessage('Description must not exceed 200 characters'),
  
  handleValidationErrors
];
export const validatePaymentReminder = [
  body('contractId')
    .notEmpty()
    .withMessage('Contract ID is required')
    .isMongoId()
    .withMessage('Invalid contract ID format'),
  
  body('paymentDetails.amount')
    .optional()
    .isFloat({ min: 1 })
    .withMessage('Payment amount must be at least 1 ETB'),
  
  body('paymentDetails.dueDate')
    .optional()
    .isISO8601()
    .withMessage('Invalid due date format'),
  
  body('paymentDetails.notes')
    .optional()
    .isLength({ max: 500 })
    .withMessage('Notes must not exceed 500 characters'),
  
  body('paymentDetails.methods')
    .optional()
    .isArray()
    .withMessage('Payment methods must be an array'),
  
  handleValidationErrors
];

export default {
  validatePayment,
  validatePaymentProcess,
  validatePayout,
  validatePayoutApproval,
  validateClaim,
  validateClaimApproval,
  validateUserRegistration,
  validateUserLogin,
  validatePolicy,
  validateAccidentReport,
  validatePaymentInitialization,
  validatePaymentReminder,
  handleValidationErrors
};