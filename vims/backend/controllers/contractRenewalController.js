// import ContractRenewalService from '../services/ContractRenewalService.js';
import ReminderAuditLog from '../models/ReminderAuditLog.js';
import Contract from '../models/Contract.js';
import PaymentReminder from '../models/PaymentReminder.js';

/**
 * Contract Renewal Controller
 * Handles manual reminder initiation and renewal workflow management
 */

/**
 * Staff manually initiates renewal reminder (ONE TIME ONLY)
 * POST /api/contracts/:contractId/renewal/initiate-reminder
 */
export const initiateRenewalReminder = async (req, res) => {
  try {
    const { contractId } = req.params;
    const staffId = req.user.id;
    const { reminderSettings } = req.body;

    console.log(`🎯 Staff ${staffId} initiating renewal reminder for contract ${contractId}`);

    // Validate staff authorization
    if (!['staff', 'admin'].includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: 'Only authorized staff can initiate renewal reminders',
        code: 'INSUFFICIENT_PERMISSIONS'
      });
    }

    // Check if contract exists and is eligible
    const contract = await Contract.findById(contractId).populate('customerId');
    if (!contract) {
      return res.status(404).json({
        success: false,
        message: 'Contract not found',
        code: 'CONTRACT_NOT_FOUND'
      });
    }

    // Validate contract eligibility
    if (contract.renewalWorkflow?.reminderActivated) {
      const activatedBy = await User.findById(contract.renewalWorkflow.reminderActivatedBy);
      return res.status(400).json({
        success: false,
        message: 'Renewal reminder already activated for this contract',
        code: 'REMINDER_ALREADY_ACTIVATED',
        details: {
          activatedAt: contract.renewalWorkflow.reminderActivatedAt,
          activatedBy: activatedBy?.fullName || 'Unknown staff member',
          currentStatus: contract.renewalWorkflow.renewalStatus
        }
      });
    }

    // Initiate the renewal reminder workflow
    const result = await ContractRenewalService.initiateRenewalReminder(
      contractId, 
      staffId, 
      reminderSettings
    );

    // Create audit log entry
    await ReminderAuditLog.create({
      contractId,
      customerId: contract.customerId._id,
      reminderId: result.reminder._id,
      eventType: 'MANUAL_ACTIVATION',
      reminderType: 'manual',
      eventData: {
        staffId,
        staffName: req.user.fullName,
        reminderNumber: result.reminder.reminderNumber,
        paymentAmount: result.reminder.paymentAmount,
        notes: 'Staff manually activated renewal reminder workflow',
        ipAddress: req.ip,
        userAgent: req.get('User-Agent')
      },
      auditTrail: {
        createdBy: 'staff',
        createdByUserId: staffId,
        source: 'ContractRenewalController'
      }
    });

    res.status(201).json({
      success: true,
      message: 'Renewal reminder workflow activated successfully',
      data: {
        reminder: result.reminder,
        automaticRemindersEnabled: result.automaticRemindersEnabled,
        workflowStatus: 'activated'
      }
    });

  } catch (error) {
    console.error('❌ Error initiating renewal reminder:', error);
    
    // Create error audit log
    if (req.params.contractId) {
      try {
        await ReminderAuditLog.create({
          contractId: req.params.contractId,
          customerId: req.user.id,
          eventType: 'SYSTEM_ERROR',
          eventData: {
            staffId: req.user.id,
            errorDetails: error.message,
            notes: 'Failed to initiate renewal reminder',
            ipAddress: req.ip
          },
          processingStatus: 'failed'
        });
      } catch (auditError) {
        console.error('Failed to create error audit log:', auditError);
      }
    }

    res.status(500).json({
      success: false,
      message: error.message || 'Failed to initiate renewal reminder',
      code: 'INITIATION_FAILED'
    });
  }
};

/**
 * Get contract renewal status and reminder history
 * GET /api/contracts/:contractId/renewal/status
 */
export const getRenewalStatus = async (req, res) => {
  try {
    const { contractId } = req.params;
    const userId = req.user.id;
    const userRole = req.user.role;

    const contract = await Contract.findById(contractId)
      .populate('customerId', 'fullName email phone')
      .populate('renewalWorkflow.reminderActivatedBy', 'fullName email');

    if (!contract) {
      return res.status(404).json({
        success: false,
        message: 'Contract not found'
      });
    }

    // Check access permissions
    if (userRole === 'customer' && contract.customerId._id.toString() !== userId) {
      return res.status(403).json({
        success: false,
        message: 'Access denied'
      });
    }

    // Get reminder history
    const reminders = await PaymentReminder.find({ contractId })
      .populate('staffId', 'fullName email')
      .sort({ createdAt: -1 });

    // Get audit logs
    const auditLogs = await ReminderAuditLog.findByContract(contractId, {
      limit: 20
    });

    // Calculate renewal metrics
    const now = new Date();
    const endDate = new Date(contract.endDate);
    const daysUntilExpiry = Math.ceil((endDate - now) / (1000 * 60 * 60 * 24));
    
    const renewalMetrics = {
      daysUntilExpiry,
      isExpired: daysUntilExpiry < 0,
      isInGracePeriod: contract.renewalWorkflow?.renewalStatus === 'grace_period',
      remindersSent: contract.renewalWorkflow?.reminderSettings?.remindersSent || 0,
      maxReminders: contract.renewalWorkflow?.reminderSettings?.maxReminders || 5,
      autoRemindersActive: contract.renewalWorkflow?.autoReminderActive || false
    };

    res.json({
      success: true,
      data: {
        contract: {
          id: contract._id,
          contractNumber: contract.contractNumber,
          status: contract.status,
          endDate: contract.endDate,
          renewalWorkflow: contract.renewalWorkflow
        },
        reminders,
        auditLogs,
        renewalMetrics
      }
    });

  } catch (error) {
    console.error('❌ Error getting renewal status:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get renewal status',
      error: error.message
    });
  }
};

/**
 * Process renewal payment and stop automatic reminders
 * POST /api/contracts/:contractId/renewal/payment
 */
export const processRenewalPayment = async (req, res) => {
  try {
    const { contractId } = req.params;
    const { paymentData } = req.body;
    const userId = req.user.id;

    console.log(`💰 Processing renewal payment for contract ${contractId}`);

    const contract = await Contract.findById(contractId);
    if (!contract) {
      return res.status(404).json({
        success: false,
        message: 'Contract not found'
      });
    }

    // Validate customer access
    if (req.user.role === 'customer' && contract.customerId.toString() !== userId) {
      return res.status(403).json({
        success: false,
        message: 'Access denied'
      });
    }

    // Process the renewal payment
    const result = await ContractRenewalService.processRenewalPayment(contractId, {
      ...paymentData,
      processedBy: userId
    });

    // Create audit log entry
    await ReminderAuditLog.create({
      contractId,
      customerId: contract.customerId,
      eventType: 'PAYMENT_RECEIVED',
      eventData: {
        paymentAmount: paymentData.amount,
        paymentId: paymentData.paymentId,
        notes: 'Renewal payment processed successfully - Automatic reminders stopped',
        processedBy: userId,
        ipAddress: req.ip
      },
      auditTrail: {
        createdBy: req.user.role,
        createdByUserId: userId,
        source: 'ContractRenewalController'
      }
    });

    res.json({
      success: true,
      message: 'Renewal payment processed successfully',
      data: {
        newEndDate: result.newEndDate,
        automaticRemindersStopped: result.automaticRemindersStopped,
        contractStatus: 'renewed'
      }
    });

  } catch (error) {
    console.error('❌ Error processing renewal payment:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to process renewal payment',
      error: error.message
    });
  }
};

/**
 * Get renewal statistics for dashboard
 * GET /api/contracts/renewal/statistics
 */
export const getRenewalStatistics = async (req, res) => {
  try {
    const userRole = req.user.role;
    
    // Only staff and admin can access statistics
    if (!['staff', 'admin'].includes(userRole)) {
      return res.status(403).json({
        success: false,
        message: 'Access denied'
      });
    }

    const stats = await ContractRenewalService.getRenewalStatistics();
    
    // Get delivery statistics from audit logs
    const deliveryStats = await ReminderAuditLog.getDeliveryStatistics({
      start: new Date(Date.now() - (30 * 24 * 60 * 60 * 1000)) // Last 30 days
    });

    res.json({
      success: true,
      data: {
        renewalStats: stats,
        deliveryStats,
        generatedAt: new Date()
      }
    });

  } catch (error) {
    console.error('❌ Error getting renewal statistics:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get renewal statistics',
      error: error.message
    });
  }
};

/**
 * Get audit logs for a contract
 * GET /api/contracts/:contractId/renewal/audit-logs
 */
export const getContractAuditLogs = async (req, res) => {
  try {
    const { contractId } = req.params;
    const { page = 1, limit = 20, eventType } = req.query;
    const userRole = req.user.role;

    // Check access permissions
    const contract = await Contract.findById(contractId);
    if (!contract) {
      return res.status(404).json({
        success: false,
        message: 'Contract not found'
      });
    }

    if (userRole === 'customer' && contract.customerId.toString() !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Access denied'
      });
    }

    // Build query options
    const options = {
      limit: parseInt(limit)
    };

    if (eventType) {
      options.eventType = eventType;
    }

    // Get audit logs
    const auditLogs = await ReminderAuditLog.findByContract(contractId, options)
      .skip((parseInt(page) - 1) * parseInt(limit))
      .populate('reminderId')
      .populate('eventData.staffId', 'fullName email');

    const totalLogs = await ReminderAuditLog.countDocuments({ contractId });

    res.json({
      success: true,
      data: {
        auditLogs,
        pagination: {
          currentPage: parseInt(page),
          totalPages: Math.ceil(totalLogs / parseInt(limit)),
          totalLogs,
          hasNext: parseInt(page) * parseInt(limit) < totalLogs,
          hasPrev: parseInt(page) > 1
        }
      }
    });

  } catch (error) {
    console.error('❌ Error getting audit logs:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get audit logs',
      error: error.message
    });
  }
};

/**
 * Stop automatic reminders manually (emergency stop)
 * POST /api/contracts/:contractId/renewal/stop-reminders
 */
export const stopAutomaticReminders = async (req, res) => {
  try {
    const { contractId } = req.params;
    const { reason } = req.body;
    const staffId = req.user.id;

    // Only staff and admin can stop reminders
    if (!['staff', 'admin'].includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: 'Only authorized staff can stop automatic reminders'
      });
    }

    const contract = await Contract.findById(contractId);
    if (!contract) {
      return res.status(404).json({
        success: false,
        message: 'Contract not found'
      });
    }

    if (!contract.renewalWorkflow?.autoReminderActive) {
      return res.status(400).json({
        success: false,
        message: 'Automatic reminders are not active for this contract'
      });
    }

    // Stop automatic reminders
    await Contract.findByIdAndUpdate(contractId, {
      'renewalWorkflow.autoReminderActive': false,
      'renewalWorkflow.autoReminderStopDate': new Date(),
      'renewalWorkflow.renewalStatus': 'reminders_stopped'
    });

    // Cancel pending reminders
    await PaymentReminder.updateMany(
      {
        contractId,
        status: { $nin: ['paid', 'cancelled'] }
      },
      {
        status: 'cancelled',
        notes: `Cancelled by staff: ${reason || 'Manual stop requested'}`
      }
    );

    // Create audit log
    await ReminderAuditLog.create({
      contractId,
      customerId: contract.customerId,
      eventType: 'REMINDERS_STOPPED',
      eventData: {
        staffId,
        staffName: req.user.fullName,
        reason: reason || 'Manual stop requested',
        notes: 'Automatic reminders stopped manually by staff',
        ipAddress: req.ip
      },
      auditTrail: {
        createdBy: 'staff',
        createdByUserId: staffId,
        source: 'ContractRenewalController'
      }
    });

    res.json({
      success: true,
      message: 'Automatic reminders stopped successfully',
      data: {
        stoppedAt: new Date(),
        reason: reason || 'Manual stop requested'
      }
    });

  } catch (error) {
    console.error('❌ Error stopping automatic reminders:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to stop automatic reminders',
      error: error.message
    });
  }
};

/**
 * Get contracts approaching expiry (for staff dashboard)
 * GET /api/contracts/renewal/approaching-expiry
 */
export const getContractsApproachingExpiry = async (req, res) => {
  try {
    const { days = 30, page = 1, limit = 20 } = req.query;
    const userRole = req.user.role;

    // Only staff and admin can access this
    if (!['staff', 'admin'].includes(userRole)) {
      return res.status(403).json({
        success: false,
        message: 'Access denied'
      });
    }

    const now = new Date();
    const futureDate = new Date(now.getTime() + (parseInt(days) * 24 * 60 * 60 * 1000));

    const contracts = await Contract.find({
      status: 'active',
      endDate: { $lte: futureDate, $gt: now }
    })
    .populate('customerId', 'fullName email phone')
    .populate('renewalWorkflow.reminderActivatedBy', 'fullName')
    .sort({ endDate: 1 })
    .skip((parseInt(page) - 1) * parseInt(limit))
    .limit(parseInt(limit));

    const totalContracts = await Contract.countDocuments({
      status: 'active',
      endDate: { $lte: futureDate, $gt: now }
    });

    // Add calculated fields
    const contractsWithMetrics = contracts.map(contract => {
      const daysUntilExpiry = Math.ceil((new Date(contract.endDate) - now) / (1000 * 60 * 60 * 24));
      return {
        ...contract.toObject(),
        daysUntilExpiry,
        urgencyLevel: daysUntilExpiry <= 7 ? 'high' : daysUntilExpiry <= 14 ? 'medium' : 'low'
      };
    });

    res.json({
      success: true,
      data: {
        contracts: contractsWithMetrics,
        pagination: {
          currentPage: parseInt(page),
          totalPages: Math.ceil(totalContracts / parseInt(limit)),
          totalContracts,
          hasNext: parseInt(page) * parseInt(limit) < totalContracts,
          hasPrev: parseInt(page) > 1
        },
        summary: {
          totalApproachingExpiry: totalContracts,
          daysFilter: parseInt(days)
        }
      }
    });

  } catch (error) {
    console.error('❌ Error getting contracts approaching expiry:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get contracts approaching expiry',
      error: error.message
    });
  }
};