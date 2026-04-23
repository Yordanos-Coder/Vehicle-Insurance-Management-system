import Contract from '../models/Contract.js';

/**
 * Middleware to validate contract access based on user role and ownership
 */
export const validateContractAccess = (allowedRoles = []) => {
  return async (req, res, next) => {
    try {
      const { contractId } = req.params;
      const userId = req.user.id;
      const userRole = req.user.role;

      // Check if user role is allowed
      if (!allowedRoles.includes(userRole)) {
        return res.status(403).json({
          success: false,
          message: 'Insufficient permissions to access this contract',
          code: 'INSUFFICIENT_PERMISSIONS'
        });
      }

      // If contractId is provided, validate access
      if (contractId) {
        const contract = await Contract.findById(contractId);
        
        if (!contract) {
          return res.status(404).json({
            success: false,
            message: 'Contract not found',
            code: 'CONTRACT_NOT_FOUND'
          });
        }

        // Customer can only access their own contracts
        if (userRole === 'customer' && contract.customerId.toString() !== userId) {
          return res.status(403).json({
            success: false,
            message: 'Access denied - You can only access your own contracts',
            code: 'ACCESS_DENIED'
          });
        }

        // Staff can access contracts they created or are assigned to
        if (userRole === 'staff') {
          const hasAccess = 
            contract.createdBy?.toString() === userId ||
            contract.workflow?.createdBy?.toString() === userId ||
            contract.renewalWorkflow?.reminderActivatedBy?.toString() === userId;
          
          // For now, allow all staff to access all contracts
          // This can be restricted later based on business rules
        }

        // Admin has access to all contracts
        // No additional checks needed for admin role

        // Attach contract to request for use in controller
        req.contract = contract;
      }

      next();
    } catch (error) {
      console.error('Contract access validation error:', error);
      res.status(500).json({
        success: false,
        message: 'Error validating contract access',
        code: 'VALIDATION_ERROR'
      });
    }
  };
};

/**
 * Middleware to check if contract is eligible for renewal operations
 */
export const validateRenewalEligibility = async (req, res, next) => {
  try {
    const contract = req.contract;
    
    if (!contract) {
      return res.status(400).json({
        success: false,
        message: 'Contract information not available',
        code: 'CONTRACT_NOT_LOADED'
      });
    }

    // Check if contract is in a valid state for renewal operations
    const validStatuses = ['active', 'expired'];
    if (!validStatuses.includes(contract.status)) {
      return res.status(400).json({
        success: false,
        message: `Contract must be active or expired for renewal operations. Current status: ${contract.status}`,
        code: 'INVALID_CONTRACT_STATUS'
      });
    }

    // Check if contract is archived
    if (contract.renewalWorkflow?.archived) {
      return res.status(400).json({
        success: false,
        message: 'Cannot perform renewal operations on archived contracts',
        code: 'CONTRACT_ARCHIVED'
      });
    }

    // Check if contract has an end date
    if (!contract.endDate) {
      return res.status(400).json({
        success: false,
        message: 'Contract must have an end date for renewal operations',
        code: 'MISSING_END_DATE'
      });
    }

    next();
  } catch (error) {
    console.error('Renewal eligibility validation error:', error);
    res.status(500).json({
      success: false,
      message: 'Error validating renewal eligibility',
      code: 'VALIDATION_ERROR'
    });
  }
};

/**
 * Middleware to validate staff permissions for renewal operations
 */
export const validateStaffRenewalPermissions = (req, res, next) => {
  const userRole = req.user.role;
  
  if (!['staff', 'admin'].includes(userRole)) {
    return res.status(403).json({
      success: false,
      message: 'Only authorized staff members can perform renewal operations',
      code: 'STAFF_ONLY_OPERATION'
    });
  }

  // Additional staff-specific validations can be added here
  // For example, checking if staff member is active, has specific permissions, etc.

  next();
};

/**
 * Middleware to log contract access for audit purposes
 */
export const logContractAccess = (action = 'access') => {
  return (req, res, next) => {
    const { contractId } = req.params;
    const userId = req.user.id;
    const userRole = req.user.role;
    const ipAddress = req.ip;
    const userAgent = req.get('User-Agent');

    // Log the access attempt
    console.log(`📋 Contract ${action}: User ${userId} (${userRole}) accessed contract ${contractId} from ${ipAddress}`);

    // You could also save this to a dedicated audit log collection
    // For now, we'll just log to console

    next();
  };
};