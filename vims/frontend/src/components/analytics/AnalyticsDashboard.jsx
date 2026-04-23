import React, { useState, useEffect } from 'react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
  LineChart, Line, PieChart, Pie, Cell, AreaChart, Area
} from 'recharts';
import {
  TrendingUp, TrendingDown, Users, FileText, DollarSign, AlertTriangle,
  Activity, Clock, CheckCircle, XCircle, RefreshCw, Download, Calendar
} from 'lucide-react';
import { motion } from 'framer-motion';
import api from '../../api/api';

const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884D8'];

const AnalyticsDashboard = () => {
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedPeriod, setSelectedPeriod] = useState('30d');
  const [realtimeStats, setRealtimeStats] = useState(null);
  const [lastUpdated, setLastUpdated] = useState(new Date());

  const periods = [
    { value: '7d', label: '7 Days' },
    { value: '30d', label: '30 Days' },
    { value: '90d', label: '90 Days' },
    { value: '365d', label: '1 Year' }
  ];

  useEffect(() => {
    fetchAnalytics();
    fetchRealtimeStats();
    const interval = setInterval(() => {
      fetchRealtimeStats();
    }, 30000);

    return () => clearInterval(interval);
  }, [selectedPeriod]);

  const fetchAnalytics = async () => {
    try {
      setLoading(true);
      const response = await api.get(`/analytics/dashboard?period=${selectedPeriod}`);
      setAnalytics(response.data.data);
      setLastUpdated(new Date());
      setError(null);
    } catch (err) {
      setError('Failed to fetch analytics data');
      console.error('Analytics fetch error:', err);
    } finally {
      setLoading(false);
    }
  };

  const fetchRealtimeStats = async () => {
    try {
      const response = await api.get('/analytics/realtime');
      setRealtimeStats(response.data.data);
    } catch (err) {
      console.error('Realtime stats fetch error:', err);
    }
  };

  const exportData = async (format = 'json') => {
    try {
      const response = await api.get(`/analytics/export?type=all&format=${format}`, {
        responseType: format === 'csv' ? 'blob' : 'json'
      });
      
      if (format === 'csv') {
        const blob = new Blob([response.data], { type: 'text/csv' });
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `analytics-${selectedPeriod}-${Date.now()}.csv`;
        a.click();
        window.URL.revokeObjectURL(url);
      } else {
        const blob = new Blob([JSON.stringify(response.data, null, 2)], { type: 'application/json' });
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `analytics-${selectedPeriod}-${Date.now()}.json`;
        a.click();
        window.URL.revokeObjectURL(url);
      }
    } catch (err) {
      console.error('Export error:', err);
    }
  };

  if (loading && !analytics) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-red-50 border border-red-200 rounded-lg p-4">
        <div className="flex items-center">
          <XCircle className="h-5 w-5 text-red-400 mr-2" />
          <span className="text-red-800">{error}</span>
          <button
            onClick={fetchAnalytics}
            className="ml-auto text-red-600 hover:text-red-800"
          >
            <RefreshCw className="h-4 w-4" />
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Analytics Dashboard</h1>
          <p className="text-gray-600">
            Last updated: {lastUpdated.toLocaleTimeString()}
          </p>
        </div>
        
        <div className="flex flex-col sm:flex-row gap-2">
          {/* Period Selector */}
          <select
            value={selectedPeriod}
            onChange={(e) => setSelectedPeriod(e.target.value)}
            className="px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            {periods.map(period => (
              <option key={period.value} value={period.value}>
                {period.label}
              </option>
            ))}
          </select>
          
          {/* Export Buttons */}
          <div className="flex gap-2">
            <button
              onClick={() => exportData('json')}
              className="px-3 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 flex items-center gap-1"
            >
              <Download className="h-4 w-4" />
              JSON
            </button>
            <button
              onClick={() => exportData('csv')}
              className="px-3 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 flex items-center gap-1"
            >
              <Download className="h-4 w-4" />
              CSV
            </button>
          </div>
          
          <button
            onClick={fetchAnalytics}
            className="px-3 py-2 bg-gray-600 text-white rounded-md hover:bg-gray-700"
            disabled={loading}
          >
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* Real-time Stats */}
      {realtimeStats && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-gradient-to-r from-blue-500 to-purple-600 rounded-lg p-6 text-white"
        >
          <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
            <Activity className="h-5 w-5" />
            Real-time Activity
          </h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="text-center">
              <div className="text-2xl font-bold">{realtimeStats.activeUsers}</div>
              <div className="text-sm opacity-90">Active Users</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold">{realtimeStats.recentActivity.registrations}</div>
              <div className="text-sm opacity-90">New Registrations (24h)</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold">{realtimeStats.recentActivity.policies}</div>
              <div className="text-sm opacity-90">New Policies (24h)</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold">{realtimeStats.recentActivity.claims}</div>
              <div className="text-sm opacity-90">New Claims (24h)</div>
            </div>
          </div>
        </motion.div>
      )}

      {/* Key Metrics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <MetricCard
          title="Total Users"
          value={analytics?.users?.total || 0}
          change={analytics?.users?.new || 0}
          changeLabel="new this period"
          icon={Users}
          color="blue"
        />
        <MetricCard
          title="Active Policies"
          value={analytics?.policies?.active || 0}
          change={analytics?.policies?.new || 0}
          changeLabel="new this period"
          icon={FileText}
          color="green"
        />
        <MetricCard
          title="Total Claims"
          value={analytics?.claims?.total || 0}
          change={analytics?.claims?.new || 0}
          changeLabel="new this period"
          icon={AlertTriangle}
          color="yellow"
        />
        <MetricCard
          title="Revenue"
          value={`ETB ${(analytics?.revenue?.total || 0).toLocaleString()}`}
          change={`ETB ${(analytics?.revenue?.new || 0).toLocaleString()}`}
          changeLabel="this period"
          icon={DollarSign}
          color="purple"
        />
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* User Registration Trend */}
        <ChartCard title="User Registration Trend">
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={analytics?.users?.registrationTrend || []}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="_id.day" />
              <YAxis />
              <Tooltip />
              <Legend />
              <Line type="monotone" dataKey="count" stroke="#8884d8" strokeWidth={2} />
            </LineChart>
          </ResponsiveContainer>
        </ChartCard>

        {/* Policy Distribution */}
        <ChartCard title="Policy Distribution by Type">
          <ResponsiveContainer width="100%" height={300}>
            <PieChart>
              <Pie
                data={Object.entries(analytics?.policies?.byType || {}).map(([key, value]) => ({
                  name: key,
                  value
                }))}
                cx="50%"
                cy="50%"
                labelLine={false}
                label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                outerRadius={80}
                fill="#8884d8"
                dataKey="value"
              >
                {Object.entries(analytics?.policies?.byType || {}).map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                ))}
              </Pie>
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
        </ChartCard>

        {/* Claims Status Distribution */}
        <ChartCard title="Claims by Status">
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={Object.entries(analytics?.claims?.byStatus || {}).map(([key, value]) => ({
              status: key,
              count: value
            }))}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="status" />
              <YAxis />
              <Tooltip />
              <Legend />
              <Bar dataKey="count" fill="#8884d8" />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>

        {/* Revenue Trend */}
        <ChartCard title="Revenue Trend">
          <ResponsiveContainer width="100%" height={300}>
            <AreaChart data={analytics?.revenue?.trend || []}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="_id.month" />
              <YAxis />
              <Tooltip formatter={(value) => [`ETB ${value.toLocaleString()}`, 'Revenue']} />
              <Legend />
              <Area type="monotone" dataKey="totalRevenue" stroke="#8884d8" fill="#8884d8" fillOpacity={0.6} />
            </AreaChart>
          </ResponsiveContainer>
        </ChartCard>
      </div>

      {/* Additional Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white rounded-lg shadow p-6">
          <h3 className="text-lg font-semibold mb-4">User Distribution</h3>
          <div className="space-y-3">
            {Object.entries(analytics?.users?.byRole || {}).map(([role, count]) => (
              <div key={role} className="flex justify-between items-center">
                <span className="capitalize">{role}</span>
                <span className="font-semibold">{count}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          <h3 className="text-lg font-semibold mb-4">Revenue by Type</h3>
          <div className="space-y-3">
            {Object.entries(analytics?.revenue?.byType || {}).map(([type, amount]) => (
              <div key={type} className="flex justify-between items-center">
                <span className="capitalize">{type.replace('_', ' ')}</span>
                <span className="font-semibold">ETB {amount.toLocaleString()}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          <h3 className="text-lg font-semibold mb-4">System Health</h3>
          {realtimeStats?.systemHealth && (
            <div className="space-y-3">
              <div className="flex justify-between items-center">
                <span>Memory Usage</span>
                <span className="font-semibold">
                  {realtimeStats.systemHealth.memory.used}MB / {realtimeStats.systemHealth.memory.total}MB
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span>Uptime</span>
                <span className="font-semibold">
                  {Math.floor(realtimeStats.systemHealth.uptime / 3600)}h {Math.floor((realtimeStats.systemHealth.uptime % 3600) / 60)}m
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span>Platform</span>
                <span className="font-semibold">{realtimeStats.systemHealth.platform}</span>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
const MetricCard = ({ title, value, change, changeLabel, icon: Icon, color }) => {
  const colorClasses = {
    blue: 'bg-blue-500',
    green: 'bg-green-500',
    yellow: 'bg-yellow-500',
    purple: 'bg-purple-500',
    red: 'bg-red-500'
  };

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      className="bg-white rounded-lg shadow p-6"
    >
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-medium text-gray-600">{title}</p>
          <p className="text-2xl font-bold text-gray-900">{value}</p>
          <p className="text-sm text-gray-500">
            <span className="font-medium text-green-600">+{change}</span> {changeLabel}
          </p>
        </div>
        <div className={`p-3 rounded-full ${colorClasses[color]} text-white`}>
          <Icon className="h-6 w-6" />
        </div>
      </div>
    </motion.div>
  );
};
const ChartCard = ({ title, children }) => (
  <motion.div
    initial={{ opacity: 0, y: 20 }}
    animate={{ opacity: 1, y: 0 }}
    className="bg-white rounded-lg shadow p-6"
  >
    <h3 className="text-lg font-semibold mb-4">{title}</h3>
    {children}
  </motion.div>
);

export default AnalyticsDashboard;
