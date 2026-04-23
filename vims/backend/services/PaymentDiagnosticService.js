import Payment from '../models/Payment.js';
import PaymentTransaction from '../models/PaymentTransaction.js';
import Contract from '../models/Contract.js';
import User from '../models/user.js';
import axios from 'axios';

/**
 * Payment Diagnostic Service
 * Provides comprehensive payment flow analysis and troubleshooting
 */
class PaymentDiagnosticService {
  constructor() {
    this.chapaSecretKey = process.env.CHAPA_SECRET_KEY;
    this.chapaBaseURL = process.env.CHAPA_BASE_URL || 'https://api.chapa.co/v1';
  }

  /**
   * Comprehensive payment flow analysis
   */
  async analyzePaymentFlow(txRef) {
    console.log(`🔍 Starting payment flow analysis for: ${txRef}`);
    
    const analysis = {
      transactionReference: txRef,
      timestamp: new Date().toISOString(),
      steps: [],
      issues: [],
      recommendations: []
    };

    try {

      const dbAnalysis = await this.analyzeDatabaseRecords(txRef);
      analysis.steps.push(dbAnalysis);
      const chapaAnalysis = await this.analyzeChapaGateway(txRef);
      analysis.steps.push(chapaAnalysis);
      if (dbAnalysis.payment) {
        const contractAnalysis = await this.analyzeContractStatus(dbAnalysis.payment.contractId);
        analysis.steps.push(contractAnalysis);
      }
      const discrepancyAnalysis = this.analyzeDiscrepancies(analysis.steps);
      analysis.issues = discrepancyAnalysis.issues;
      analysis.recommendations = discrepancyAnalysis.recommendations;

      console.log(`✅ Payment flow analysis completed for: ${txRef}`);
      return analysis;

    } catch (error) {
      console.error(`❌ Payment flow analysis failed for ${txRef}:`, error);
      analysis.issues.push({
        type: 'ANALYSIS_ERROR',
        message: error.message,
        severity: 'HIGH'
      });
      return analysis;
    }
  }

  /**
   * Analyze database records
   */
  async analyzeDatabaseRecords(txRef) {
    console.log(`📊 Analyzing database records for: ${txRef}`);
    
    const step = {
      name: 'DATABASE_ANALYSIS',
      timestamp: new Date().toISOString(),
      status: 'CHECKING',
      data: {}
    };

    try {

      const payment = await Payment.findOne({
        $or: [
          { chapaReference: txRef },
          { transactionId: txRef },
          { chapaTransactionId: txRef }
        ]
      }).populate('contractId').populate('customerId');

      if (!payment) {
        step.status = 'NOT_FOUND';
        step.issues = [{
          type: 'PAYMENT_NOT_FOUND',
          message: 'Payment record not found in database',
          severity: 'HIGH'
        }];
        return step;
      }

      step.payment = {
        id: payment._id,
        transactionId: payment.transactionId,
        status: payment.status,
        amount: payment.amount,
        currency: payment.currency,
        createdAt: payment.createdAt,
        paidAt: payment.paidAt,
        gatewayResponse: payment.gatewayResponse,
        metadata: payment.metadata
      };
      const duplicates = await Payment.find({
        contractId: payment.contractId,
        status: { $in: ['completed', 'processing'] },
        _id: { $ne: payment._id }
      });

      if (duplicates.length > 0) {
        step.issues = step.issues || [];
        step.issues.push({
          type: 'DUPLICATE_PAYMENTS',
          message: `Found ${duplicates.length} other payments for the same contract`,
          severity: 'MEDIUM',
          data: duplicates.map(d => ({ id: d._id, status: d.status, amount: d.amount }))
        });
      }

      step.status = 'FOUND';
      console.log(`✅ Database analysis completed for: ${txRef}`);
      return step;

    } catch (error) {
      console.error(`❌ Database analysis failed for ${txRef}:`, error);
      step.status = 'ERROR';
      step.error = error.message;
      return step;
    }
  }

  /**
   * Analyze Chapa gateway status
   */
  async analyzeChapaGateway(txRef) {
    console.log(`🌐 Analyzing Chapa gateway for: ${txRef}`);
    
    const step = {
      name: 'CHAPA_GATEWAY_ANALYSIS',
      timestamp: new Date().toISOString(),
      status: 'CHECKING',
      data: {}
    };

    try {
      if (!this.chapaSecretKey) {
        step.status = 'CONFIG_ERROR';
        step.issues = [{
          type: 'MISSING_CONFIG',
          message: 'Chapa secret key not configured',
          severity: 'HIGH'
        }];
        return step;
      }
      const response = await axios.get(
        `${this.chapaBaseURL}/transaction/verify/${txRef}`,
        {
          headers: {
            'Authorization': `Bearer ${this.chapaSecretKey}`,
            'Content-Type': 'application/json'
          },
          timeout: 10000
        }
      );

      step.chapaResponse = {
        status: response.status,
        data: response.data
      };

      if (response.data.status === 'success') {
        step.status = 'VERIFIED';
        step.chapaTransaction = response.data.data;
      } else {
        step.status = 'FAILED';
        step.issues = [{
          type: 'CHAPA_VERIFICATION_FAILED',
          message: response.data.message || 'Chapa verification failed',
          severity: 'HIGH'
        }];
      }

      console.log(`✅ Chapa gateway analysis completed for: ${txRef}`);
      return step;

    } catch (error) {
      console.error(`❌ Chapa gateway analysis failed for ${txRef}:`, error);
      
      step.status = 'ERROR';
      step.error = error.message;
      
      if (error.response) {
        step.chapaError = {
          status: error.response.status,
          data: error.response.data
        };
        
        if (error.response.status === 404) {
          step.issues = [{
            type: 'TRANSACTION_NOT_FOUND_AT_CHAPA',
            message: 'Transaction not found at Chapa gateway',
            severity: 'HIGH'
          }];
        } else if (error.response.status === 401) {
          step.issues = [{
            type: 'CHAPA_AUTH_ERROR',
            message: 'Authentication failed with Chapa gateway',
            severity: 'HIGH'
          }];
        }
      } else if (error.code === 'ECONNABORTED') {
        step.issues = [{
          type: 'CHAPA_TIMEOUT',
          message: 'Timeout connecting to Chapa gateway',
          severity: 'MEDIUM'
        }];
      } else {
        step.issues = [{
          type: 'CHAPA_CONNECTION_ERROR',
          message: 'Failed to connect to Chapa gateway',
          severity: 'HIGH'
        }];
      }
      
      return step;
    }
  }

  /**
   * Analyze contract status
   */
  async analyzeContractStatus(contractId) {
    console.log(`📋 Analyzing contract status for: ${contractId}`);
    
    const step = {
      name: 'CONTRACT_ANALYSIS',
      timestamp: new Date().toISOString(),
      status: 'CHECKING',
      data: {}
    };

    try {
      const contract = await Contract.findById(contractId).populate('customerId');
      
      if (!contract) {
        step.status = 'NOT_FOUND';
        step.issues = [{
          type: 'CONTRACT_NOT_FOUND',
          message: 'Contract not found',
          severity: 'HIGH'
        }];
        return step;
      }

      step.contract = {
        id: contract._id,
        number: contract.contractNumber,
        status: contract.status,
        policyType: contract.policyType,
        createdAt: contract.createdAt,
        workflow: contract.workflow
      };
      const expectedStatuses = ['paid', 'active', 'pending_payment'];
      if (!expectedStatuses.includes(contract.status)) {
        step.issues = step.issues || [];
        step.issues.push({
          type: 'UNEXPECTED_CONTRACT_STATUS',
          message: `Contract status '${contract.status}' is unexpected for a payment`,
          severity: 'MEDIUM'
        });
      }

      step.status = 'ANALYZED';
      console.log(`✅ Contract analysis completed for: ${contractId}`);
      return step;

    } catch (error) {
      console.error(`❌ Contract analysis failed for ${contractId}:`, error);
      step.status = 'ERROR';
      step.error = error.message;
      return step;
    }
  }

  /**
   * Analyze discrepancies between systems
   */
  analyzeDiscrepancies(steps) {
    console.log(`🔍 Analyzing discrepancies between systems`);
    
    const issues = [];
    const recommendations = [];

    const dbStep = steps.find(s => s.name === 'DATABASE_ANALYSIS');
    const chapaStep = steps.find(s => s.name === 'CHAPA_GATEWAY_ANALYSIS');
    const contractStep = steps.find(s => s.name === 'CONTRACT_ANALYSIS');
    if (dbStep?.payment && chapaStep?.chapaTransaction) {
      const dbStatus = dbStep.payment.status;
      const chapaStatus = chapaStep.chapaTransaction.status;

      if (dbStatus !== chapaStatus) {
        issues.push({
          type: 'STATUS_MISMATCH',
          message: `Database status '${dbStatus}' doesn't match Chapa status '${chapaStatus}'`,
          severity: 'HIGH',
          data: { dbStatus, chapaStatus }
        });

        if (chapaStatus === 'success' && dbStatus !== 'completed') {
          recommendations.push({
            type: 'UPDATE_DATABASE_STATUS',
            message: 'Update database payment status to completed',
            action: 'UPDATE_PAYMENT_STATUS',
            priority: 'HIGH'
          });
        }
      }
      const dbAmount = parseFloat(dbStep.payment.amount);
      const chapaAmount = parseFloat(chapaStep.chapaTransaction.amount);

      if (Math.abs(dbAmount - chapaAmount) > 0.01) {
        issues.push({
          type: 'AMOUNT_MISMATCH',
          message: `Database amount ${dbAmount} doesn't match Chapa amount ${chapaAmount}`,
          severity: 'HIGH',
          data: { dbAmount, chapaAmount }
        });
      }
    }
    if (dbStep?.payment && contractStep?.contract) {
      const paymentStatus = dbStep.payment.status;
      const contractStatus = contractStep.contract.status;

      if (paymentStatus === 'completed' && contractStatus !== 'paid') {
        issues.push({
          type: 'CONTRACT_STATUS_INCONSISTENT',
          message: `Payment is completed but contract status is '${contractStatus}'`,
          severity: 'MEDIUM',
          data: { paymentStatus, contractStatus }
        });

        recommendations.push({
          type: 'UPDATE_CONTRACT_STATUS',
          message: 'Update contract status to paid',
          action: 'UPDATE_CONTRACT_STATUS',
          priority: 'MEDIUM'
        });
      }
    }
    if (!dbStep?.payment) {
      recommendations.push({
        type: 'CREATE_PAYMENT_RECORD',
        message: 'Create payment record in database if Chapa shows successful payment',
        action: 'CREATE_PAYMENT_RECORD',
        priority: 'HIGH'
      });
    }

    console.log(`✅ Discrepancy analysis completed. Found ${issues.length} issues, ${recommendations.length} recommendations`);
    
    return { issues, recommendations };
  }

  /**
   * Get payment statistics for diagnostics
   */
  async getPaymentStatistics(timeframe = '24h') {
    console.log(`📊 Getting payment statistics for timeframe: ${timeframe}`);
    
    try {
      const now = new Date();
      let startDate;

      switch (timeframe) {
        case '1h':
          startDate = new Date(now.getTime() - 60 * 60 * 1000);
          break;
        case '24h':
          startDate = new Date(now.getTime() - 24 * 60 * 60 * 1000);
          break;
        case '7d':
          startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
          break;
        case '30d':
          startDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
          break;
        default:
          startDate = new Date(now.getTime() - 24 * 60 * 60 * 1000);
      }

      const stats = await Payment.aggregate([
        {
          $match: {
            createdAt: { $gte: startDate }
          }
        },
        {
          $group: {
            _id: '$status',
            count: { $sum: 1 },
            totalAmount: { $sum: '$amount' },
            avgAmount: { $avg: '$amount' }
          }
        }
      ]);

      const totalPayments = await Payment.countDocuments({
        createdAt: { $gte: startDate }
      });

      const failedPayments = await Payment.countDocuments({
        createdAt: { $gte: startDate },
        status: { $in: ['failed', 'cancelled'] }
      });

      const successRate = totalPayments > 0 ? ((totalPayments - failedPayments) / totalPayments * 100).toFixed(2) : 0;

      console.log(`✅ Payment statistics retrieved for ${timeframe}`);
      
      return {
        timeframe,
        startDate,
        endDate: now,
        totalPayments,
        failedPayments,
        successRate: `${successRate}%`,
        statusBreakdown: stats,
        generatedAt: new Date().toISOString()
      };

    } catch (error) {
      console.error(`❌ Failed to get payment statistics:`, error);
      throw error;
    }
  }

  /**
   * Check system health
   */
  async checkSystemHealth() {
    console.log(`🏥 Checking payment system health`);
    
    const health = {
      timestamp: new Date().toISOString(),
      status: 'HEALTHY',
      checks: []
    };

    try {

      const dbCheck = await this.checkDatabaseHealth();
      health.checks.push(dbCheck);
      const chapaCheck = await this.checkChapaHealth();
      health.checks.push(chapaCheck);
      const processingCheck = await this.checkRecentProcessing();
      health.checks.push(processingCheck);
      const failedChecks = health.checks.filter(c => c.status === 'FAILED');
      if (failedChecks.length > 0) {
        health.status = 'UNHEALTHY';
      } else {
        const warningChecks = health.checks.filter(c => c.status === 'WARNING');
        if (warningChecks.length > 0) {
          health.status = 'DEGRADED';
        }
      }

      console.log(`✅ System health check completed: ${health.status}`);
      return health;

    } catch (error) {
      console.error(`❌ System health check failed:`, error);
      health.status = 'UNHEALTHY';
      health.error = error.message;
      return health;
    }
  }

  /**
   * Check database health
   */
  async checkDatabaseHealth() {
    const check = {
      name: 'DATABASE_CONNECTIVITY',
      status: 'CHECKING',
      timestamp: new Date().toISOString()
    };

    try {

      const recentPayments = await Payment.countDocuments({
        createdAt: { $gte: new Date(Date.now() - 60 * 60 * 1000) }
      });

      check.status = 'HEALTHY';
      check.data = { recentPayments };
      
    } catch (error) {
      check.status = 'FAILED';
      check.error = error.message;
    }

    return check;
  }

  /**
   * Check Chapa health
   */
  async checkChapaHealth() {
    const check = {
      name: 'CHAPA_CONNECTIVITY',
      status: 'CHECKING',
      timestamp: new Date().toISOString()
    };

    try {
      if (!this.chapaSecretKey) {
        check.status = 'FAILED';
        check.error = 'Chapa secret key not configured';
        return check;
      }
      const response = await axios.get(
        `${this.chapaBaseURL}/transaction/verify/test-connectivity-check`,
        {
          headers: {
            'Authorization': `Bearer ${this.chapaSecretKey}`,
            'Content-Type': 'application/json'
          },
          timeout: 5000
        }
      );
      check.status = 'HEALTHY';
      check.data = { responseTime: Date.now() - new Date(check.timestamp).getTime() };
      
    } catch (error) {
      if (error.response && error.response.status === 404) {

        check.status = 'HEALTHY';
        check.data = { responseTime: Date.now() - new Date(check.timestamp).getTime() };
      } else if (error.response && error.response.status === 401) {
        check.status = 'FAILED';
        check.error = 'Chapa authentication failed';
      } else if (error.code === 'ECONNABORTED') {
        check.status = 'WARNING';
        check.error = 'Chapa response timeout';
      } else {
        check.status = 'FAILED';
        check.error = error.message;
      }
    }

    return check;
  }

  /**
   * Check recent payment processing
   */
  async checkRecentProcessing() {
    const check = {
      name: 'RECENT_PROCESSING',
      status: 'CHECKING',
      timestamp: new Date().toISOString()
    };

    try {
      const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000);
      
      const recentPayments = await Payment.find({
        createdAt: { $gte: oneHourAgo }
      }).sort({ createdAt: -1 }).limit(10);

      const failedRecent = recentPayments.filter(p => p.status === 'failed').length;
      const successRate = recentPayments.length > 0 ? 
        ((recentPayments.length - failedRecent) / recentPayments.length * 100).toFixed(2) : 100;

      check.data = {
        recentCount: recentPayments.length,
        failedCount: failedRecent,
        successRate: `${successRate}%`
      };

      if (parseFloat(successRate) < 50) {
        check.status = 'FAILED';
        check.error = 'High failure rate in recent payments';
      } else if (parseFloat(successRate) < 80) {
        check.status = 'WARNING';
        check.error = 'Elevated failure rate in recent payments';
      } else {
        check.status = 'HEALTHY';
      }
      
    } catch (error) {
      check.status = 'FAILED';
      check.error = error.message;
    }

    return check;
  }
}

export default PaymentDiagnosticService;