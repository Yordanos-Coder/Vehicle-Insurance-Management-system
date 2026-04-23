import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import {
  BarChart3, Users, FileText, DollarSign, TrendingUp,
  Settings, Search, Filter, Calendar, Download, RefreshCw
} from 'lucide-react';
import AnalyticsDashboard from '../analytics/AnalyticsDashboard';
import { useAuth } from '../../hooks/useAuth';
import { useSocket } from '../../hooks/useSocket';
import api from '../../api/api';

const AdvancedDashboard = () => {
  const { user } = useAuth();
  const { isConnected } = useSocket();
  const [activeTab, setActiveTab] = useState('overview');
  const [dashboardData, setDashboardData] = useState(null);
  const [loading, setLoading] = useState(true);

  const tabs = [
    { id: 'overview', label: 'Overview', icon: BarChart3 },
    { id: 'analytics', label: 'Analytics', icon: TrendingUp },
    { id: 'users', label: 'Users', icon: Users },
    { id: 'policies', label: 'Policies', icon: FileText },
    { id: 'revenue', label: 'Revenue', icon: DollarSign }
  ];

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      const response = await api.get('/analytics/dashboard?period=30d');
      setDashboardData(response.data.data);
    } catch (error) {
      console.error('Failed to fetch dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading advanced dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow-sm border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            {/* Logo and Title */}
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <h1 className="text-2xl font-bold text-gray-900">VIMS Dashboard</h1>
              </div>
              <div className="ml-4 flex items-center">
                <div className={`w-2 h-2 rounded-full ${isConnected ? 'bg-green-500' : 'bg-red-500'}`}></div>
                <span className="ml-2 text-sm text-gray-600">
                  {isConnected ? 'Connected' : 'Disconnected'}
                </span>
              </div>
            </div>

            {/* Search and Actions */}
            <div className="flex items-center space-x-4">
              {/* Search */}
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
                <input
                  type="text"
                  placeholder="Search..."
                  className="pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 w-64"
                />
              </div>

              {/* User Menu */}
              <div className="flex items-center space-x-2">
                <div className="w-8 h-8 bg-blue-600 rounded-full flex items-center justify-center">
                  <span className="text-white text-sm font-medium">
                    {user?.fullName ? user.fullName.charAt(0) : 'U'}
                  </span>
                </div>
                <span className="text-sm font-medium text-gray-700">{user?.fullName}</span>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Navigation Tabs */}
      <nav className="bg-white border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex space-x-8">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center space-x-2 py-4 px-1 border-b-2 font-medium text-sm ${
                    activeTab === tab.id
                      ? 'border-blue-500 text-blue-600'
                      : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </nav>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <AnimatePresence mode="wait">
          <motion.div
            key={activeTab}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            transition={{ duration: 0.2 }}
          >
            {activeTab === 'overview' && <OverviewTab data={dashboardData} />}
            {activeTab === 'analytics' && <AnalyticsDashboard />}
            {activeTab === 'users' && <UsersTab />}
            {activeTab === 'policies' && <PoliciesTab />}
            {activeTab === 'revenue' && <RevenueTab />}
          </motion.div>
        </AnimatePresence>
      </main>
    </div>
  );
};
const OverviewTab = ({ data }) => {
  const quickStats = [
    {
      title: 'Total Users',
      value: data?.users?.total || 0,
      change: `+${data?.users?.new || 0}`,
      changeType: 'increase',
      icon: Users,
      color: 'blue'
    },
    {
      title: 'Active Policies',
      value: data?.policies?.active || 0,
      change: `+${data?.policies?.new || 0}`,
      changeType: 'increase',
      icon: FileText,
      color: 'green'
    },
    {
      title: 'Total Claims',
      value: data?.claims?.total || 0,
      change: `${data?.claims?.pending || 0} pending`,
      changeType: 'neutral',
      icon: BarChart3,
      color: 'yellow'
    },
    {
      title: 'Revenue (ETB)',
      value: (data?.revenue?.total || 0).toLocaleString(),
      change: `+${(data?.revenue?.new || 0).toLocaleString()}`,
      changeType: 'increase',
      icon: DollarSign,
      color: 'purple'
    }
  ];

  return (
    <div className="space-y-6">
      {/* Quick Stats */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {quickStats.map((stat, index) => (
          <QuickStatCard key={index} {...stat} />
        ))}
      </div>

      {/* Recent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <RecentActivity />
        <SystemHealth />
      </div>
    </div>
  );
};
const QuickStatCard = ({ title, value, change, changeType, icon: Icon, color }) => {
  const colorClasses = {
    blue: 'bg-blue-500',
    green: 'bg-green-500',
    yellow: 'bg-yellow-500',
    purple: 'bg-purple-500'
  };

  const changeColors = {
    increase: 'text-green-600',
    decrease: 'text-red-600',
    neutral: 'text-gray-600'
  };

  return (
    <motion.div
      whileHover={{ scale: 1.02 }}
      className="bg-white rounded-lg shadow p-6"
    >
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-medium text-gray-600">{title}</p>
          <p className="text-2xl font-bold text-gray-900">{value}</p>
          <p className={`text-sm ${changeColors[changeType]}`}>
            {change}
          </p>
        </div>
        <div className={`p-3 rounded-full ${colorClasses[color]} text-white`}>
          <Icon className="w-6 h-6" />
        </div>
      </div>
    </motion.div>
  );
};
const RecentActivity = () => {
  const activities = [
    { type: 'user', message: 'New user registered', time: '2 minutes ago' },
    { type: 'policy', message: 'Policy renewed', time: '5 minutes ago' },
    { type: 'claim', message: 'Claim submitted', time: '10 minutes ago' },
    { type: 'payment', message: 'Payment completed', time: '15 minutes ago' }
  ];

  return (
    <div className="bg-white rounded-lg shadow p-6">
      <h3 className="text-lg font-semibold mb-4">Recent Activity</h3>
      <div className="space-y-3">
        {activities.map((activity, index) => (
          <div key={index} className="flex items-center space-x-3">
            <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
            <div className="flex-1">
              <p className="text-sm text-gray-900">{activity.message}</p>
              <p className="text-xs text-gray-500">{activity.time}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
const SystemHealth = () => {
  return (
    <div className="bg-white rounded-lg shadow p-6">
      <h3 className="text-lg font-semibold mb-4">System Health</h3>
      <div className="space-y-4">
        <div className="flex justify-between items-center">
          <span className="text-sm text-gray-600">Server Status</span>
          <span className="text-sm font-medium text-green-600">Online</span>
        </div>
        <div className="flex justify-between items-center">
          <span className="text-sm text-gray-600">Database</span>
          <span className="text-sm font-medium text-green-600">Connected</span>
        </div>
        <div className="flex justify-between items-center">
          <span className="text-sm text-gray-600">API Response</span>
          <span className="text-sm font-medium text-green-600">Fast</span>
        </div>
        <div className="flex justify-between items-center">
          <span className="text-sm text-gray-600">Last Backup</span>
          <span className="text-sm font-medium text-gray-900">2 hours ago</span>
        </div>
      </div>
    </div>
  );
};
const UsersTab = () => <div className="bg-white rounded-lg shadow p-6"><h2 className="text-xl font-semibold">Users Management</h2><p className="text-gray-600 mt-2">Advanced user management features coming soon...</p></div>;
const PoliciesTab = () => <div className="bg-white rounded-lg shadow p-6"><h2 className="text-xl font-semibold">Policies Management</h2><p className="text-gray-600 mt-2">Advanced policy management features coming soon...</p></div>;
const RevenueTab = () => <div className="bg-white rounded-lg shadow p-6"><h2 className="text-xl font-semibold">Revenue Analytics</h2><p className="text-gray-600 mt-2">Advanced revenue analytics coming soon...</p></div>;

export default AdvancedDashboard;
