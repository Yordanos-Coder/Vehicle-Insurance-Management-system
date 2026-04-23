import asyncHandler from 'express-async-handler';
import AnalyticsService from '../services/AnalyticsService.js';
import User from '../models/user.js';
import Policy from '../models/policy.js';
import Claim from '../models/claim.js';
import Payment from '../models/Payment.js';
export const getDashboardAnalytics = asyncHandler(async (req, res) => {
  const { startDate, endDate, period = '30d' } = req.query;
  let start, end;
  if (startDate && endDate) {
    start = new Date(startDate);
    end = new Date(endDate);
  } else {
    end = new Date();
    const days = period === '7d' ? 7 : period === '30d' ? 30 : period === '90d' ? 90 : 365;
    start = new Date(end.getTime() - days * 24 * 60 * 60 * 1000);
  }

  const analytics = await AnalyticsService.getDashboardAnalytics(start, end, req.user.role);

  res.json({
    success: true,
    data: analytics,
    period: { start, end },
    generatedAt: new Date()
  });
});
export const getUserAnalytics = asyncHandler(async (req, res) => {
  const { startDate, endDate, period = '30d' } = req.query;
  
  let start, end;
  if (startDate && endDate) {
    start = new Date(startDate);
    end = new Date(endDate);
  } else {
    end = new Date();
    const days = period === '7d' ? 7 : period === '30d' ? 30 : period === '90d' ? 90 : 365;
    start = new Date(end.getTime() - days * 24 * 60 * 60 * 1000);
  }

  const userAnalytics = await AnalyticsService.getUserAnalytics(start, end);

  res.json({
    success: true,
    data: userAnalytics,
    period: { start, end }
  });
});
export const getPolicyAnalytics = asyncHandler(async (req, res) => {
  const { startDate, endDate, period = '30d' } = req.query;
  
  let start, end;
  if (startDate && endDate) {
    start = new Date(startDate);
    end = new Date(endDate);
  } else {
    end = new Date();
    const days = period === '7d' ? 7 : period === '30d' ? 30 : period === '90d' ? 90 : 365;
    start = new Date(end.getTime() - days * 24 * 60 * 60 * 1000);
  }

  const policyAnalytics = await AnalyticsService.getPolicyAnalytics(start, end);

  res.json({
    success: true,
    data: policyAnalytics,
    period: { start, end }
  });
});
export const getClaimsAnalytics = asyncHandler(async (req, res) => {
  const { startDate, endDate, period = '30d' } = req.query;
  
  let start, end;
  if (startDate && endDate) {
    start = new Date(startDate);
    end = new Date(endDate);
  } else {
    end = new Date();
    const days = period === '7d' ? 7 : period === '30d' ? 30 : period === '90d' ? 90 : 365;
    start = new Date(end.getTime() - days * 24 * 60 * 60 * 1000);
  }

  const claimsAnalytics = await AnalyticsService.getClaimAnalytics(start, end);

  res.json({
    success: true,
    data: claimsAnalytics,
    period: { start, end }
  });
});
export const getRevenueAnalytics = asyncHandler(async (req, res) => {
  const { startDate, endDate, period = '30d' } = req.query;
  
  let start, end;
  if (startDate && endDate) {
    start = new Date(startDate);
    end = new Date(endDate);
  } else {
    end = new Date();
    const days = period === '7d' ? 7 : period === '30d' ? 30 : period === '90d' ? 90 : 365;
    start = new Date(end.getTime() - days * 24 * 60 * 60 * 1000);
  }

  const revenueAnalytics = await AnalyticsService.getRevenueAnalytics(start, end);

  res.json({
    success: true,
    data: revenueAnalytics,
    period: { start, end }
  });
});
export const getPerformanceMetrics = asyncHandler(async (req, res) => {
  if (req.user.role !== 'admin') {
    return res.status(403).json({
      success: false,
      message: 'Access denied. Admin role required.'
    });
  }

  const { startDate, endDate, period = '24h' } = req.query;
  
  let start, end;
  if (startDate && endDate) {
    start = new Date(startDate);
    end = new Date(endDate);
  } else {
    end = new Date();
    const hours = period === '1h' ? 1 : period === '24h' ? 24 : period === '7d' ? 168 : 720;
    start = new Date(end.getTime() - hours * 60 * 60 * 1000);
  }

  const performanceMetrics = await AnalyticsService.getPerformanceMetrics(start, end);

  res.json({
    success: true,
    data: performanceMetrics,
    period: { start, end }
  });
});
export const generateReport = asyncHandler(async (req, res) => {
  const { type, startDate, endDate, format = 'json' } = req.body;

  if (!type) {
    return res.status(400).json({
      success: false,
      message: 'Report type is required'
    });
  }

  const validTypes = ['users', 'policies', 'claims', 'revenue', 'performance', 'dashboard'];
  if (!validTypes.includes(type)) {
    return res.status(400).json({
      success: false,
      message: 'Invalid report type',
      validTypes
    });
  }
  const start = startDate ? new Date(startDate) : new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
  const end = endDate ? new Date(endDate) : new Date();

  const report = await AnalyticsService.generateReport(type, start, end, format);

  if (format === 'csv') {
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename="${type}-report-${start.toISOString().split('T')[0]}-${end.toISOString().split('T')[0]}.csv"`);
    res.send(report);
  } else {
    res.json({
      success: true,
      report
    });
  }
});
export const getRealtimeStats = asyncHandler(async (req, res) => {
  const now = new Date();
  const oneHourAgo = new Date(now.getTime() - 60 * 60 * 1000);
  const oneDayAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000);

  const [
    activeUsers,
    recentRegistrations,
    recentPolicies,
    recentClaims,
    recentPayments,
    systemHealth
  ] = await Promise.all([

    User.countDocuments({
      lastActive: { $gte: oneHourAgo }
    }),
    User.countDocuments({
      createdAt: { $gte: oneDayAgo }
    }),
    Policy.countDocuments({
      createdAt: { $gte: oneDayAgo }
    }),
    Claim.countDocuments({
      createdAt: { $gte: oneDayAgo }
    }),
    Payment.countDocuments({
      createdAt: { $gte: oneDayAgo }
    }),
    getSystemHealth()
  ]);

  res.json({
    success: true,
    data: {
      activeUsers,
      recentActivity: {
        registrations: recentRegistrations,
        policies: recentPolicies,
        claims: recentClaims,
        payments: recentPayments
      },
      systemHealth,
      timestamp: now
    }
  });
});
export const getUserActivityTimeline = asyncHandler(async (req, res) => {
  const { userId } = req.params;
  const { limit = 50, page = 1 } = req.query;
  const user = await User.findById(userId);
  if (!user) {
    return res.status(404).json({
      success: false,
      message: 'User not found'
    });
  }
  const Analytics = (await import('../models/Analytics.js')).default;
  
  const activities = await Analytics.find({ userId })
    .sort({ timestamp: -1 })
    .limit(limit * 1)
    .skip((page - 1) * limit)
    .select('eventType eventData timestamp requestInfo');

  const totalActivities = await Analytics.countDocuments({ userId });

  res.json({
    success: true,
    data: {
      user: {
        id: user._id,
        fullName: user.fullName,
        email: user.email,
        role: user.role
      },
      activities,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total: totalActivities,
        pages: Math.ceil(totalActivities / limit)
      }
    }
  });
});
export const getSystemOverview = asyncHandler(async (req, res) => {
  if (req.user.role !== 'admin') {
    return res.status(403).json({
      success: false,
      message: 'Access denied. Admin role required.'
    });
  }

  const [
    totalUsers,
    totalPolicies,
    totalClaims,
    totalPayments,
    systemHealth,
    databaseStats
  ] = await Promise.all([
    User.countDocuments(),
    Policy.countDocuments(),
    Claim.countDocuments(),
    Payment.countDocuments(),
    getSystemHealth(),
    getDatabaseStats()
  ]);

  res.json({
    success: true,
    data: {
      totals: {
        users: totalUsers,
        policies: totalPolicies,
        claims: totalClaims,
        payments: totalPayments
      },
      systemHealth,
      database: databaseStats,
      timestamp: new Date()
    }
  });
});
export const exportAnalyticsData = asyncHandler(async (req, res) => {
  if (req.user.role !== 'admin') {
    return res.status(403).json({
      success: false,
      message: 'Access denied. Admin role required.'
    });
  }

  const { type, startDate, endDate, format = 'json' } = req.query;

  const start = startDate ? new Date(startDate) : new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
  const end = endDate ? new Date(endDate) : new Date();

  let data;
  switch (type) {
    case 'all':
      data = await AnalyticsService.getDashboardAnalytics(start, end, 'admin');
      break;
    case 'users':
      data = await AnalyticsService.getUserAnalytics(start, end);
      break;
    case 'policies':
      data = await AnalyticsService.getPolicyAnalytics(start, end);
      break;
    case 'claims':
      data = await AnalyticsService.getClaimAnalytics(start, end);
      break;
    case 'revenue':
      data = await AnalyticsService.getRevenueAnalytics(start, end);
      break;
    default:
      return res.status(400).json({
        success: false,
        message: 'Invalid export type'
      });
  }

  const exportData = {
    type,
    period: { start, end },
    exportedAt: new Date(),
    exportedBy: req.user.id,
    data
  };

  if (format === 'csv') {

    const csv = convertToCSV(exportData);
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename="analytics-${type}-${Date.now()}.csv"`);
    res.send(csv);
  } else {
    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Content-Disposition', `attachment; filename="analytics-${type}-${Date.now()}.json"`);
    res.json(exportData);
  }
});
async function getSystemHealth() {
  const memoryUsage = process.memoryUsage();
  const uptime = process.uptime();
  
  return {
    memory: {
      used: Math.round(memoryUsage.heapUsed / 1024 / 1024),
      total: Math.round(memoryUsage.heapTotal / 1024 / 1024),
      external: Math.round(memoryUsage.external / 1024 / 1024)
    },
    uptime: Math.round(uptime),
    nodeVersion: process.version,
    platform: process.platform,
    cpuUsage: process.cpuUsage()
  };
}
async function getDatabaseStats() {
  try {
    const mongoose = await import('mongoose');
    const db = mongoose.default.connection.db;
    
    const stats = await db.stats();
    
    return {
      collections: stats.collections,
      dataSize: Math.round(stats.dataSize / 1024 / 1024),
      storageSize: Math.round(stats.storageSize / 1024 / 1024),
      indexes: stats.indexes,
      indexSize: Math.round(stats.indexSize / 1024 / 1024)
    };
  } catch (error) {
    console.error('Database stats error:', error);
    return {
      error: 'Unable to retrieve database statistics'
    };
  }
}
function convertToCSV(data) {

  const headers = ['Metric', 'Value'];
  const rows = [];
  
  function flattenObject(obj, prefix = '') {
    for (const key in obj) {
      if (typeof obj[key] === 'object' && obj[key] !== null && !Array.isArray(obj[key])) {
        flattenObject(obj[key], prefix + key + '.');
      } else {
        rows.push([prefix + key, obj[key]]);
      }
    }
  }
  
  flattenObject(data);
  
  const csvContent = [
    headers.join(','),
    ...rows.map(row => row.map(cell => `"${cell}"`).join(','))
  ].join('\n');
  
  return csvContent;
}