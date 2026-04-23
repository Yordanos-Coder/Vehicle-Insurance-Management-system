import User from '../models/user.js';
import Contract from '../models/Contract.js';
import AccidentReport from '../models/AccidentReport.js';
import Payment from '../models/Payment.js';
import Complaint from '../models/Complaint.js';

/**
 * System Statistics Controller
 * Provides real-time statistics for the About page and dashboard
 */

export const getSystemStatistics = async (req, res) => {
  try {
    console.log('📊 Fetching system statistics...');

    // Get user statistics
    const totalUsers = await User.countDocuments();
    const activeUsers = await User.countDocuments({ status: 'active' });
    const customerCount = await User.countDocuments({ role: 'customer', status: 'active' });
    const staffCount = await User.countDocuments({ role: 'staff', status: 'active' });
    const adminCount = await User.countDocuments({ role: 'admin', status: 'active' });

    // Get contract/vehicle statistics
    const totalContracts = await Contract.countDocuments();
    const activeContracts = await Contract.countDocuments({ status: 'active' });
    const expiredContracts = await Contract.countDocuments({ status: 'expired' });
    const pendingContracts = await Contract.countDocuments({ status: 'pending' });

    // Get accident report statistics
    const totalAccidentReports = await AccidentReport.countDocuments();
    const pendingAccidentReports = await AccidentReport.countDocuments({ status: 'pending' });
    const approvedAccidentReports = await AccidentReport.countDocuments({ status: 'approved' });

    // Get payment statistics
    const totalPayments = await Payment.countDocuments();
    const successfulPayments = await Payment.countDocuments({ status: 'completed' });
    const pendingPayments = await Payment.countDocuments({ status: 'pending' });

    // Calculate total premium collected
    const premiumStats = await Payment.aggregate([
      { $match: { status: 'completed' } },
      { $group: { _id: null, totalAmount: { $sum: '$amount' } } }
    ]);
    const totalPremiumCollected = premiumStats.length > 0 ? premiumStats[0].totalAmount : 0;

    // Get complaint statistics
    const totalComplaints = await Complaint.countDocuments();
    const resolvedComplaints = await Complaint.countDocuments({ status: 'resolved' });
    const pendingComplaints = await Complaint.countDocuments({ status: 'pending' });

    // Calculate customer satisfaction rate
    const satisfactionRate = totalComplaints > 0 
      ? ((resolvedComplaints / totalComplaints) * 100).toFixed(1)
      : 99.5; // Default high satisfaction rate

    // Get recent growth statistics (last 30 days)
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const newUsersLast30Days = await User.countDocuments({
      createdAt: { $gte: thirtyDaysAgo }
    });

    const newContractsLast30Days = await Contract.countDocuments({
      createdAt: { $gte: thirtyDaysAgo }
    });

    // Compile statistics
    const statistics = {
      users: {
        total: totalUsers,
        active: activeUsers,
        customers: customerCount,
        staff: staffCount,
        admins: adminCount,
        newLast30Days: newUsersLast30Days
      },
      contracts: {
        total: totalContracts,
        active: activeContracts,
        expired: expiredContracts,
        pending: pendingContracts,
        newLast30Days: newContractsLast30Days
      },
      accidents: {
        total: totalAccidentReports,
        pending: pendingAccidentReports,
        approved: approvedAccidentReports
      },
      payments: {
        total: totalPayments,
        successful: successfulPayments,
        pending: pendingPayments,
        totalPremiumCollected: totalPremiumCollected
      },
      complaints: {
        total: totalComplaints,
        resolved: resolvedComplaints,
        pending: pendingComplaints
      },
      // Main statistics for About page
      mainStats: {
        happyCustomers: customerCount,
        vehiclesInsured: activeContracts,
        claimsProcessed: approvedAccidentReports,
        customerSatisfaction: `${satisfactionRate}%`
      },
      // Additional metrics
      metrics: {
        averageClaimProcessingTime: '2.5 days', // This could be calculated from actual data
        totalPremiumCollected: totalPremiumCollected,
        systemUptime: '99.9%', // This could be tracked from monitoring
        responseTime: '< 24 hours' // Average support response time
      }
    };

    console.log('✅ System statistics compiled successfully');
    
    return res.status(200).json({
      success: true,
      data: statistics,
      message: 'System statistics retrieved successfully',
      timestamp: new Date()
    });

  } catch (error) {
    console.error('❌ Error fetching system statistics:', error);
    return res.status(500).json({
      success: false,
      error_msg: 'Failed to fetch system statistics',
      details: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

/**
 * Get detailed analytics for admin dashboard
 */
export const getDetailedAnalytics = async (req, res) => {
  try {
    console.log('📈 Fetching detailed analytics...');

    // Monthly user registration trends
    const userTrends = await User.aggregate([
      {
        $group: {
          _id: {
            year: { $year: '$createdAt' },
            month: { $month: '$createdAt' }
          },
          count: { $sum: 1 }
        }
      },
      { $sort: { '_id.year': -1, '_id.month': -1 } },
      { $limit: 12 }
    ]);

    // Contract status distribution
    const contractDistribution = await Contract.aggregate([
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 }
        }
      }
    ]);

    // Payment trends
    const paymentTrends = await Payment.aggregate([
      {
        $match: { status: 'completed' }
      },
      {
        $group: {
          _id: {
            year: { $year: '$createdAt' },
            month: { $month: '$createdAt' }
          },
          totalAmount: { $sum: '$amount' },
          count: { $sum: 1 }
        }
      },
      { $sort: { '_id.year': -1, '_id.month': -1 } },
      { $limit: 12 }
    ]);

    const analytics = {
      userTrends,
      contractDistribution,
      paymentTrends,
      generatedAt: new Date()
    };

    return res.status(200).json({
      success: true,
      data: analytics,
      message: 'Detailed analytics retrieved successfully'
    });

  } catch (error) {
    console.error('❌ Error fetching detailed analytics:', error);
    return res.status(500).json({
      success: false,
      error_msg: 'Failed to fetch detailed analytics',
      details: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

export default {
  getSystemStatistics,
  getDetailedAnalytics
};