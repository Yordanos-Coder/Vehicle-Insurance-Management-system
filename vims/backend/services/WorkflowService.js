/**
 * Workflow Service - Manages contract status transitions and notifications
 */

import Contract from '../models/Contract.js';
import NotificationService from './NotificationService.js';

class WorkflowService {
  
  /**
   * Status transition rules
   */
  static statusTransitions = {
    'draft': ['pending_review'],
    'pending_review': ['premium_calculated', 'rejected'],
    'premium_calculated': ['payment_pending', 'rejected'],
    'payment_pending': ['payment_completed', 'premium_calculated'],
    'payment_completed': ['admin_review', 'rejected'],
    'admin_review': ['approved', 'rejected'],
    'approved': ['active'],
    'rejected': [],
    'active': ['expired'],
    'expired': []
  };

  /**
   * Validate status transition
   */
  static isValidTransition(currentStatus, newStatus) {
    const allowedTransitions = this.statusTransitions[currentStatus] || [];
    return allowedTransitions.includes(newStatus);
  }

  /**
   * Update contract status with validation and notifications
   */
  static async updateContractStatus(contractId, newStatus, updateData = {}, userId = null) {
    try {
      const contract = await Contract.findById(contractId);
      
      if (!contract) {
        throw new Error('Contract not found');
      }
      if (!this.isValidTransition(contract.status, newStatus)) {
        throw new Error(`Invalid status transition from ${contract.status} to ${newStatus}`);
      }
      const updateFields = {
        ...updateData,
        status: newStatus,
        [`${newStatus}At`]: new Date()
      };

      if (userId) {
        updateFields[`${newStatus}By`] = userId;
      }

      const updatedContract = await Contract.findByIdAndUpdate(
        contractId,
        updateFields,
        { new: true }
      ).populate('customerId', 'fullName email phone');
      await this.sendStatusNotification(updatedContract, newStatus, userId);

      return updatedContract;

    } catch (error) {
      console.error('❌ WorkflowService.updateContractStatus error:', error.message);
      throw error;
    }
  }

  /**
   * Send notifications based on status change
   */
  static async sendStatusNotification(contract, newStatus, userId) {
    try {
      const notifications = this.getStatusNotifications(newStatus, contract);
      
      for (const notification of notifications) {

        await Contract.findByIdAndUpdate(contract._id, {
          $push: {
            notifications: {
              ...notification,
              sentBy: userId,
              sentAt: new Date()
            }
          }
        });
        if (notification.sendExternal) {
          await NotificationService.sendNotification(
            contract.customerId,
            notification.type,
            notification.message,
            notification.data
          );
        }
      }

    } catch (error) {
      console.error('❌ WorkflowService.sendStatusNotification error:', error.message);

    }
  }

  /**
   * Get notifications for status changes
   */
  static getStatusNotifications(status, contract) {
    const notifications = [];

    switch (status) {
      case 'pending_review':
        notifications.push({
          type: 'contract_submitted',
          message: 'Your insurance contract has been submitted and is under review by our staff.',
          data: { contractNumber: contract.contractNumber },
          sendExternal: true
        });
        break;

      case 'premium_calculated':
        notifications.push({
          type: 'premium_calculated',
          message: `Your insurance premium has been calculated: ${contract.premiumAmount} ETB. Please proceed with payment.`,
          data: { 
            contractNumber: contract.contractNumber,
            premiumAmount: contract.premiumAmount
          },
          sendExternal: true
        });
        break;

      case 'payment_completed':
        notifications.push({
          type: 'payment_received',
          message: 'Payment received successfully. Your contract is now under final review.',
          data: { 
            contractNumber: contract.contractNumber,
            paymentAmount: contract.paidAmount
          },
          sendExternal: true
        });
        break;

      case 'approved':
        notifications.push({
          type: 'contract_approved',
          message: `Congratulations! Your insurance contract has been approved. Policy Number: ${contract.policyNumber}`,
          data: { 
            contractNumber: contract.contractNumber,
            policyNumber: contract.policyNumber
          },
          sendExternal: true
        });
        break;

      case 'rejected':
        notifications.push({
          type: 'contract_rejected',
          message: `Your insurance contract has been rejected. ${contract.rejectionReason?.details || 'Please contact support for more information.'}`,
          data: { 
            contractNumber: contract.contractNumber,
            rejectionReason: contract.rejectionReason?.details
          },
          sendExternal: true
        });
        break;

      case 'active':
        notifications.push({
          type: 'policy_active',
          message: `Your insurance policy is now active! Policy Number: ${contract.policyNumber}`,
          data: { 
            contractNumber: contract.contractNumber,
            policyNumber: contract.policyNumber,
            startDate: contract.startDate,
            endDate: contract.endDate
          },
          sendExternal: true
        });
        break;
    }

    return notifications;
  }

  /**
   * Get contracts by status for different roles
   */
  static async getContractsByStatus(status, role = null) {
    try {
      let query = { status };
      if (role === 'staff') {
        query.status = { $in: ['draft', 'pending_review'] };
      } else if (role === 'admin') {
        query.status = { $in: ['payment_completed', 'admin_review'] };
      }

      const contracts = await Contract.find(query)
        .populate('customerId', 'fullName email phone')
        .populate('calculatedBy', 'fullName email')
        .populate('approvedBy', 'fullName email')
        .sort({ createdAt: -1 })
        .lean();

      return contracts;

    } catch (error) {
      console.error('❌ WorkflowService.getContractsByStatus error:', error.message);
      throw error;
    }
  }

  /**
   * Get workflow statistics
   */
  static async getWorkflowStats() {
    try {
      const stats = await Contract.aggregate([
        {
          $group: {
            _id: '$status',
            count: { $sum: 1 },
            totalPremium: { $sum: '$premiumAmount' }
          }
        },
        {
          $sort: { count: -1 }
        }
      ]);
      const processingTimes = await Contract.aggregate([
        {
          $match: {
            status: { $in: ['approved', 'rejected'] }
          }
        },
        {
          $project: {
            processingTime: {
              $subtract: [
                { $ifNull: ['$approvedAt', '$rejectedAt'] },
                '$createdAt'
              ]
            }
          }
        },
        {
          $group: {
            _id: null,
            avgProcessingTime: { $avg: '$processingTime' },
            minProcessingTime: { $min: '$processingTime' },
            maxProcessingTime: { $max: '$processingTime' }
          }
        }
      ]);

      return {
        statusDistribution: stats,
        processingTimes: processingTimes[0] || {},
        totalContracts: stats.reduce((sum, stat) => sum + stat.count, 0)
      };

    } catch (error) {
      console.error('❌ WorkflowService.getWorkflowStats error:', error.message);
      throw error;
    }
  }

  /**
   * Auto-transition contracts based on business rules
   */
  static async autoTransitionContracts() {
    try {

      const approvedContracts = await Contract.find({
        status: 'approved',
        paymentStatus: 'paid',
        startDate: { $lte: new Date() }
      });

      for (const contract of approvedContracts) {
        await this.updateContractStatus(contract._id, 'active');
      }
      const expiredContracts = await Contract.find({
        status: 'active',
        endDate: { $lt: new Date() }
      });

      for (const contract of expiredContracts) {
        await this.updateContractStatus(contract._id, 'expired');
      }

      return {
        activated: approvedContracts.length,
        expired: expiredContracts.length
      };

    } catch (error) {
      console.error('❌ WorkflowService.autoTransitionContracts error:', error.message);
      throw error;
    }
  }

  /**
   * Get contract timeline for display
   */
  static getContractTimeline(contract) {
    const timeline = [];
    timeline.push({
      status: 'draft',
      title: 'Contract Submitted',
      description: 'Customer submitted insurance application',
      timestamp: contract.createdAt,
      completed: true
    });
    if (contract.status !== 'draft') {
      timeline.push({
        status: 'pending_review',
        title: 'Under Staff Review',
        description: 'Staff reviewing contract details',
        timestamp: contract.pending_reviewAt || contract.createdAt,
        completed: true
      });
    }
    if (['premium_calculated', 'payment_pending', 'payment_completed', 'admin_review', 'approved', 'active'].includes(contract.status)) {
      timeline.push({
        status: 'premium_calculated',
        title: 'Premium Calculated',
        description: `Premium set at ${contract.premiumAmount} ETB`,
        timestamp: contract.premiumCalculatedAt,
        completed: true
      });
    }
    if (['payment_completed', 'admin_review', 'approved', 'active'].includes(contract.status)) {
      timeline.push({
        status: 'payment_completed',
        title: 'Payment Completed',
        description: 'Customer completed premium payment',
        timestamp: contract.paymentDate,
        completed: true
      });
    }
    if (['approved', 'active'].includes(contract.status)) {
      timeline.push({
        status: 'approved',
        title: 'Contract Approved',
        description: 'Administrator approved the contract',
        timestamp: contract.approvedAt,
        completed: true
      });
    }
    if (contract.status === 'active') {
      timeline.push({
        status: 'active',
        title: 'Policy Active',
        description: 'Insurance policy is now active',
        timestamp: contract.activeAt || contract.startDate,
        completed: true
      });
    }
    if (contract.status === 'rejected') {
      timeline.push({
        status: 'rejected',
        title: 'Contract Rejected',
        description: contract.rejectionReason?.details || 'Contract was rejected',
        timestamp: contract.rejectedAt,
        completed: true,
        error: true
      });
    }

    return timeline;
  }
}

export default WorkflowService;