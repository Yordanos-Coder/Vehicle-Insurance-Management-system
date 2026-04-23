import cron from 'node-cron';
import ContractRenewalService from '../services/ContractRenewalService.js';
import ReminderAuditLog from '../models/ReminderAuditLog.js';

/**
 * Contract Renewal Background Jobs
 * Handles scheduled tasks for the automatic renewal reminder system
 */
class ContractRenewalJobs {
  
  static isInitialized = false;
  static jobs = new Map();
  
  /**
   * Initialize all contract renewal background jobs
   */
  static initialize() {
    if (this.isInitialized) {
      console.log('⚠️ Contract renewal jobs already initialized');
      return;
    }
    
    console.log('🚀 Initializing Contract Renewal Background Jobs...');
    
    try {
      // Job 1: Check contracts approaching expiry (Daily at 9:00 AM)
      const expiryCheckJob = cron.schedule('0 9 * * *', async () => {
        console.log('⏰ Running daily contract expiry check...');
        try {
          const count = await ContractRenewalService.checkContractsApproachingExpiry();
          console.log(`✅ Processed ${count} contracts approaching expiry`);
          
          // Log job execution
          await this.logJobExecution('EXPIRY_CHECK', { contractsProcessed: count });
        } catch (error) {
          console.error('❌ Error in expiry check job:', error);
          await this.logJobExecution('EXPIRY_CHECK', { error: error.message }, 'failed');
        }
      }, {
        scheduled: false,
        timezone: process.env.TIMEZONE || 'Africa/Addis_Ababa'
      });
      
      this.jobs.set('expiryCheck', expiryCheckJob);
      
      // Job 2: Send scheduled automatic reminders (Daily at 10:00 AM)
      const reminderJob = cron.schedule('0 10 * * *', async () => {
        console.log('📧 Running daily automatic reminder dispatch...');
        try {
          const count = await ContractRenewalService.sendScheduledReminders();
          console.log(`✅ Sent ${count} automatic reminders`);
          
          await this.logJobExecution('AUTOMATIC_REMINDERS', { remindersSent: count });
        } catch (error) {
          console.error('❌ Error in reminder job:', error);
          await this.logJobExecution('AUTOMATIC_REMINDERS', { error: error.message }, 'failed');
        }
      }, {
        scheduled: false,
        timezone: process.env.TIMEZONE || 'Africa/Addis_Ababa'
      });
      
      this.jobs.set('automaticReminders', reminderJob);
      
      // Job 3: Process expired contracts (Daily at 11:00 AM)
      const expiredContractsJob = cron.schedule('0 11 * * *', async () => {
        console.log('⚠️ Running daily expired contract processing...');
        try {
          const count = await ContractRenewalService.processExpiredContracts();
          console.log(`✅ Processed ${count} expired contracts`);
          
          await this.logJobExecution('EXPIRED_CONTRACTS', { contractsProcessed: count });
        } catch (error) {
          console.error('❌ Error in expired contracts job:', error);
          await this.logJobExecution('EXPIRED_CONTRACTS', { error: error.message }, 'failed');
        }
      }, {
        scheduled: false,
        timezone: process.env.TIMEZONE || 'Africa/Addis_Ababa'
      });
      
      this.jobs.set('expiredContracts', expiredContractsJob);
      
      // Job 4: Archive contracts after grace period (Daily at 12:00 PM)
      const archivalJob = cron.schedule('0 12 * * *', async () => {
        console.log('📦 Running daily contract archival...');
        try {
          const count = await ContractRenewalService.archiveExpiredContracts();
          console.log(`✅ Archived ${count} contracts`);
          
          await this.logJobExecution('CONTRACT_ARCHIVAL', { contractsArchived: count });
        } catch (error) {
          console.error('❌ Error in archival job:', error);
          await this.logJobExecution('CONTRACT_ARCHIVAL', { error: error.message }, 'failed');
        }
      }, {
        scheduled: false,
        timezone: process.env.TIMEZONE || 'Africa/Addis_Ababa'
      });
      
      this.jobs.set('contractArchival', archivalJob);
      
      // Job 5: Retry failed reminder deliveries (Every 2 hours)
      const retryJob = cron.schedule('0 */2 * * *', async () => {
        console.log('🔄 Running failed reminder retry job...');
        try {
          const count = await this.retryFailedReminders();
          if (count > 0) {
            console.log(`✅ Retried ${count} failed reminders`);
          }
          
          await this.logJobExecution('RETRY_FAILED_REMINDERS', { retriesAttempted: count });
        } catch (error) {
          console.error('❌ Error in retry job:', error);
          await this.logJobExecution('RETRY_FAILED_REMINDERS', { error: error.message }, 'failed');
        }
      }, {
        scheduled: false,
        timezone: process.env.TIMEZONE || 'Africa/Addis_Ababa'
      });
      
      this.jobs.set('retryFailedReminders', retryJob);
      
      // Job 6: Cleanup old audit logs (Weekly on Sunday at 2:00 AM)
      const cleanupJob = cron.schedule('0 2 * * 0', async () => {
        console.log('🧹 Running weekly audit log cleanup...');
        try {
          const count = await this.cleanupOldAuditLogs();
          console.log(`✅ Cleaned up ${count} old audit logs`);
          
          await this.logJobExecution('AUDIT_LOG_CLEANUP', { logsDeleted: count });
        } catch (error) {
          console.error('❌ Error in cleanup job:', error);
          await this.logJobExecution('AUDIT_LOG_CLEANUP', { error: error.message }, 'failed');
        }
      }, {
        scheduled: false,
        timezone: process.env.TIMEZONE || 'Africa/Addis_Ababa'
      });
      
      this.jobs.set('auditLogCleanup', cleanupJob);
      
      this.isInitialized = true;
      console.log(`✅ Contract Renewal Jobs initialized successfully (${this.jobs.size} jobs)`);
      
    } catch (error) {
      console.error('❌ Failed to initialize contract renewal jobs:', error);
      throw error;
    }
  }
  
  /**
   * Start all background jobs
   */
  static start() {
    if (!this.isInitialized) {
      this.initialize();
    }
    
    console.log('▶️ Starting Contract Renewal Background Jobs...');
    
    this.jobs.forEach((job, name) => {
      job.start();
      console.log(`✅ Started job: ${name}`);
    });
    
    console.log(`🚀 All ${this.jobs.size} contract renewal jobs are now running`);
  }
  
  /**
   * Stop all background jobs
   */
  static stop() {
    console.log('⏹️ Stopping Contract Renewal Background Jobs...');
    
    this.jobs.forEach((job, name) => {
      job.stop();
      console.log(`⏹️ Stopped job: ${name}`);
    });
    
    console.log('✅ All contract renewal jobs stopped');
  }
  
  /**
   * Get status of all jobs
   */
  static getStatus() {
    const status = {};
    
    this.jobs.forEach((job, name) => {
      status[name] = {
        running: job.running || false,
        scheduled: job.scheduled || false,
        nextRun: job.nextDate ? job.nextDate().toISOString() : null
      };
    });
    
    return {
      initialized: this.isInitialized,
      totalJobs: this.jobs.size,
      jobs: status
    };
  }
  
  /**
   * Restart a specific job
   */
  static restartJob(jobName) {
    const job = this.jobs.get(jobName);
    if (job) {
      job.stop();
      job.start();
      console.log(`🔄 Restarted job: ${jobName}`);
      return true;
    }
    return false;
  }
  
  /**
   * Retry failed reminder deliveries
   */
  static async retryFailedReminders() {
    try {
      const failedLogs = await ReminderAuditLog.findFailedDeliveries();
      let retryCount = 0;
      
      for (const log of failedLogs) {
        try {
          // Attempt to resend the reminder
          if (log.reminderId) {
            await ContractRenewalService.sendRenewalReminder(log.reminderId, 'automatic');
            
            // Update the audit log
            log.retryCount += 1;
            log.processingStatus = 'completed';
            log.nextRetryTime = null;
            await log.save();
            
            retryCount++;
          }
        } catch (error) {
          console.error(`Failed to retry reminder ${log._id}:`, error);
          
          // Update retry information
          log.retryCount += 1;
          if (log.retryCount >= log.maxRetries) {
            log.processingStatus = 'cancelled';
            log.nextRetryTime = null;
          } else {
            // Schedule next retry with exponential backoff
            log.nextRetryTime = new Date(Date.now() + (log.retryCount * 60 * 60 * 1000));
          }
          await log.save();
        }
      }
      
      return retryCount;
    } catch (error) {
      console.error('Error retrying failed reminders:', error);
      throw error;
    }
  }
  
  /**
   * Cleanup old audit logs based on retention policy
   */
  static async cleanupOldAuditLogs() {
    try {
      const now = new Date();
      
      // Delete logs that have passed their retention date
      const result = await ReminderAuditLog.deleteMany({
        'complianceData.dataRetentionDate': { $lt: now }
      });
      
      return result.deletedCount || 0;
    } catch (error) {
      console.error('Error cleaning up audit logs:', error);
      throw error;
    }
  }
  
  /**
   * Log job execution for monitoring
   */
  static async logJobExecution(jobType, data, status = 'completed') {
    try {
      await ReminderAuditLog.create({
        eventType: 'SYSTEM_JOB',
        processingStatus: status,
        eventData: {
          jobType,
          executionData: data,
          systemVersion: process.env.SYSTEM_VERSION || '1.0.0',
          notes: `Background job execution: ${jobType}`
        },
        auditTrail: {
          createdBy: 'system',
          source: 'ContractRenewalJobs'
        }
      });
    } catch (error) {
      console.error('Failed to log job execution:', error);
    }
  }
  
  /**
   * Run a specific job manually (for testing/debugging)
   */
  static async runJobManually(jobName) {
    console.log(`🔧 Running job manually: ${jobName}`);
    
    try {
      switch (jobName) {
        case 'expiryCheck':
          const expiryCount = await ContractRenewalService.checkContractsApproachingExpiry();
          console.log(`✅ Manual expiry check completed: ${expiryCount} contracts processed`);
          return { success: true, count: expiryCount };
          
        case 'automaticReminders':
          const reminderCount = await ContractRenewalService.sendScheduledReminders();
          console.log(`✅ Manual reminder dispatch completed: ${reminderCount} reminders sent`);
          return { success: true, count: reminderCount };
          
        case 'expiredContracts':
          const expiredCount = await ContractRenewalService.processExpiredContracts();
          console.log(`✅ Manual expired contract processing completed: ${expiredCount} contracts processed`);
          return { success: true, count: expiredCount };
          
        case 'contractArchival':
          const archivalCount = await ContractRenewalService.archiveExpiredContracts();
          console.log(`✅ Manual contract archival completed: ${archivalCount} contracts archived`);
          return { success: true, count: archivalCount };
          
        case 'retryFailedReminders':
          const retryCount = await this.retryFailedReminders();
          console.log(`✅ Manual retry completed: ${retryCount} reminders retried`);
          return { success: true, count: retryCount };
          
        case 'auditLogCleanup':
          const cleanupCount = await this.cleanupOldAuditLogs();
          console.log(`✅ Manual cleanup completed: ${cleanupCount} logs deleted`);
          return { success: true, count: cleanupCount };
          
        default:
          throw new Error(`Unknown job: ${jobName}`);
      }
    } catch (error) {
      console.error(`❌ Manual job execution failed: ${jobName}`, error);
      return { success: false, error: error.message };
    }
  }
}

export default ContractRenewalJobs;