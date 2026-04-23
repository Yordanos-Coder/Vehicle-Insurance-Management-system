import React, { useState, useEffect, useMemo } from 'react';
import { 
  FaUsers, 
  FaCarCrash, 
  FaShieldAlt, 
  FaFileAlt, 
  FaChartLine, 
  FaBell,
  FaCogs,
  FaExclamationTriangle,
  FaCheckCircle,
  FaTimesCircle,
  FaClock,
  FaMoneyBillWave,
  FaCalendarAlt,
  FaEye,
  FaEdit,
  FaTrash,
  FaDownload,
  FaFilter,
  FaSearch,
  FaSync,
  FaTachometerAlt,
  FaGlobe,
  FaRocket,
  FaLifeRing
} from 'react-icons/fa';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { API_BASE } from '../../api/auth';

const AdvancedAdminDashboard = ({ user }) => {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('overview');
  const [dashboardData, setDashboardData] = useState({
    users: [],
    policies: [],
    claims: [],
    accidents: [],
    payments: [],
    analytics: {}
  });
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    totalUsers: 0,
    activePolicies: 0,
    pendingClaims: 0,
    totalRevenue: 0,
    recentAccidents: 0,
    systemHealth: 95
  });
  const [filters, setFilters] = useState({
    dateRange: '30days',
    status: 'all',
    type: 'all',
    search: ''
  });

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    setLoading(true);
    try {
      const token = JSON.parse(localStorage.getItem('user'))?.token;
      const headers = { Authorization: `Bearer ${token}` };

      const [usersRes, policiesRes, claimsRes, accidentsRes, paymentsRes] = await Promise.allSettled([
        axios.get(`${API_BASE}/admin/users`, { headers }),
        axios.get(`${API_BASE}/admin/policies`, { headers }),
        axios.get(`${API_BASE}/admin/claims`, { headers }),
        axios.get(`${API_BASE}/admin/accidents`, { headers }),
        axios.get(`${API_BASE}/admin/payments`, { headers })
      ]);

      const users = usersRes.status === 'fulfilled' ? usersRes.value.data.users || [] : [];
      const policies = policiesRes.status === 'fulfilled' ? policiesRes.value.data.policies || [] : [];
      const claims = claimsRes.status === 'fulfilled' ? claimsRes.value.data.claims || [] : [];
      const accidents = accidentsRes.status === 'fulfilled' ? accidentsRes.value.data.accidents || [] : [];
      const payments = paymentsRes.status === 'fulfilled' ? paymentsRes.value.data.payments || [] : [];

      setDashboardData({ users, policies, claims, accidents, payments });
      setStats({
        totalUsers: users.length,
        activePolicies: policies.filter(p => p.status === 'active').length,
        pendingClaims: claims.filter(c => c.status === 'pending').length,
        totalRevenue: payments.reduce((sum, p) => sum + (p.amount || 0), 0),
        recentAccidents: accidents.filter(a => {
          const accidentDate = new Date(a.accidentDate);
          const thirtyDaysAgo = new Date();
          thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
          return accidentDate >= thirtyDaysAgo;
        }).length,
        systemHealth: 95
      });
    } catch (error) {
      console.error('Failed to fetch dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };
  const analyticsData = useMemo(() => {
    const { users, policies, claims, accidents, payments } = dashboardData;
    const userGrowth = users.reduce((acc, user) => {
      const month = new Date(user.createdAt).toISOString().slice(0, 7);
      acc[month] = (acc[month] || 0) + 1;
      return acc;
    }, {});
    const claimsByStatus = claims.reduce((acc, claim) => {
      acc[claim.status] = (acc[claim.status] || 0) + 1;
      return acc;
    }, {});
    const revenueByMonth = payments.reduce((acc, payment) => {
      const month = new Date(payment.createdAt || payment.date).toISOString().slice(0, 7);
      acc[month] = (acc[month] || 0) + (payment.amount || 0);
      return acc;
    }, {});
    const policyDistribution = policies.reduce((acc, policy) => {
      const type = policy.coverage || policy.type || 'Comprehensive';
      acc[type] = (acc[type] || 0) + 1;
      return acc;
    }, {});

    return {
      userGrowth,
      claimsByStatus,
      revenueByMonth,
      policyDistribution
    };
  }, [dashboardData]);

  const StatCard = ({ title, value, icon: Icon, color, trend, onClick }) => (
    <div 
      onClick={onClick}
      className={`bg-white p-6 rounded-2xl shadow-lg border-l-4 cursor-pointer transition-all duration-300 hover:shadow-xl hover:-translate-y-1 ${
        color === 'blue' ? 'border-blue-500' :
        color === 'green' ? 'border-green-500' :
        color === 'red' ? 'border-red-500' :
        color === 'yellow' ? 'border-yellow-500' :
        'border-purple-500'
      }`}
    >
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-medium text-gray-600 mb-1">{title}</p>
          <p className="text-3xl font-bold text-gray-900">{value}</p>
          {trend && (
            <p className={`text-sm mt-2 ${trend > 0 ? 'text-green-600' : 'text-red-600'}`}>
              {trend > 0 ? '↗' : '↘'} {Math.abs(trend)}% from last month
            </p>
          )}
        </div>
        <div className={`p-3 rounded-xl ${
          color === 'blue' ? 'bg-blue-50' :
          color === 'green' ? 'bg-green-50' :
          color === 'red' ? 'bg-red-50' :
          color === 'yellow' ? 'bg-yellow-50' :
          'bg-purple-50'
        }`}>
          <Icon className={`text-2xl ${
            color === 'blue' ? 'text-blue-500' :
            color === 'green' ? 'text-green-500' :
            color === 'red' ? 'text-red-500' :
            color === 'yellow' ? 'text-yellow-500' :
            'text-purple-500'
          }`} />
        </div>
      </div>
    </div>
  );

  const QuickActionCard = ({ icon, title, description, onClick, color = "blue" }) => (
    <button
      onClick={onClick}
      className={`p-6 rounded-2xl shadow-lg hover:shadow-xl transition-all duration-300 text-left w-full bg-gradient-to-br ${
        color === 'blue' ? 'from-blue-50 to-blue-100 hover:from-blue-100 hover:to-blue-200' :
        color === 'green' ? 'from-green-50 to-green-100 hover:from-green-100 hover:to-green-200' :
        color === 'red' ? 'from-red-50 to-red-100 hover:from-red-100 hover:to-red-200' :
        color === 'yellow' ? 'from-yellow-50 to-yellow-100 hover:from-yellow-100 hover:to-yellow-200' :
        'from-purple-50 to-purple-100 hover:from-purple-100 hover:to-purple-200'
      }`}
    >
      <div className="flex items-center gap-4">
        <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${
          color === 'blue' ? 'bg-blue-500 text-white' :
          color === 'green' ? 'bg-green-500 text-white' :
          color === 'red' ? 'bg-red-500 text-white' :
          color === 'yellow' ? 'bg-yellow-500 text-white' :
          'bg-purple-500 text-white'
        }`}>
          {icon}
        </div>
        <div className="flex-1">
          <h3 className="font-bold text-gray-900 text-lg">{title}</h3>
          <p className="text-gray-600 text-sm mt-1">{description}</p>
        </div>
      </div>
    </button>
  );

  const RecentActivityItem = ({ activity }) => (
    <div className="flex items-start gap-3 p-3 hover:bg-gray-50 rounded-lg transition-colors">
      <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs ${
        activity.type === 'user' ? 'bg-blue-100 text-blue-600' :
        activity.type === 'claim' ? 'bg-red-100 text-red-600' :
        activity.type === 'policy' ? 'bg-green-100 text-green-600' :
        'bg-gray-100 text-gray-600'
      }`}>
        {activity.type === 'user' ? <FaUsers /> :
         activity.type === 'claim' ? <FaCarCrash /> :
         activity.type === 'policy' ? <FaShieldAlt /> :
         <FaBell />}
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium text-gray-900">{activity.message}</p>
        <p className="text-xs text-gray-500 mt-1">{activity.time}</p>
      </div>
    </div>
  );

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-100">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="text-gray-600 mt-3">Loading advanced dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-gradient-to-r from-purple-600 to-indigo-600 p-8 rounded-2xl shadow-lg mb-8 text-white">
        <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-6">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 bg-white/20 rounded-2xl flex items-center justify-center shadow-lg">
              <FaTachometerAlt className="text-2xl" />
            </div>
            <div>
              <h1 className="text-3xl font-bold">
                Advanced Admin Dashboard
              </h1>
              <p className="text-purple-100 mt-2 text-lg">
                Complete system oversight and management
              </p>
            </div>
          </div>
          
          <div className="flex items-center gap-4">
            <button
              onClick={fetchDashboardData}
              className="flex items-center gap-2 bg-white/20 hover:bg-white/30 text-white px-4 py-3 rounded-xl font-medium transition-colors"
            >
              <FaSync className={loading ? "animate-spin" : ""} />
              Refresh
            </button>
            <div className="bg-white/20 rounded-xl p-4 text-center">
              <p className="text-sm">System Health</p>
              <p className="text-2xl font-bold">{stats.systemHealth}%</p>
            </div>
          </div>
        </div>
      </div>

      {/* Stats Overview */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 xl:grid-cols-6 gap-6 mb-8">
        <StatCard
          title="Total Users"
          value={stats.totalUsers}
          icon={FaUsers}
          color="blue"
          trend={12}
          onClick={() => setActiveTab('users')}
        />
        <StatCard
          title="Active Policies"
          value={stats.activePolicies}
          icon={FaShieldAlt}
          color="green"
          trend={8}
          onClick={() => setActiveTab('policies')}
        />
        <StatCard
          title="Pending Claims"
          value={stats.pendingClaims}
          icon={FaCarCrash}
          color="red"
          trend={-5}
          onClick={() => setActiveTab('claims')}
        />
        <StatCard
          title="Total Revenue"
          value={`$${stats.totalRevenue.toLocaleString()}`}
          icon={FaMoneyBillWave}
          color="yellow"
          trend={15}
          onClick={() => setActiveTab('analytics')}
        />
        <StatCard
          title="Recent Accidents"
          value={stats.recentAccidents}
          icon={FaExclamationTriangle}
          color="red"
          trend={-10}
          onClick={() => setActiveTab('accidents')}
        />
        <StatCard
          title="System Health"
          value={`${stats.systemHealth}%`}
          icon={FaRocket}
          color="purple"
          trend={2}
          onClick={() => setActiveTab('system')}
        />
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <QuickActionCard
          icon={<FaUsers />}
          title="User Management"
          description="Manage users, roles, and permissions"
          onClick={() => navigate('/admin/users')}
          color="blue"
        />
        <QuickActionCard
          icon={<FaCarCrash />}
          title="Accident Management"
          description="Review and process accident reports"
          onClick={() => navigate('/admin/accidents')}
          color="red"
        />
        <QuickActionCard
          icon={<FaFileAlt />}
          title="Document Center"
          description="Manage system documents and files"
          onClick={() => navigate('/admin/documents')}
          color="green"
        />
        <QuickActionCard
          icon={<FaCogs />}
          title="System Settings"
          description="Configure system parameters"
          onClick={() => navigate('/admin/settings')}
          color="purple"
        />
      </div>

      {/* Advanced Dashboard Tabs */}
      <div className="bg-white rounded-2xl shadow-lg border border-gray-100">
        <div className="border-b border-gray-200">
          <nav className="flex space-x-8 px-6">
            {[
              { id: 'overview', label: 'Overview', icon: <FaTachometerAlt /> },
              { id: 'users', label: 'User Analytics', icon: <FaUsers /> },
              { id: 'policies', label: 'Policy Management', icon: <FaShieldAlt /> },
              { id: 'claims', label: 'Claims Processing', icon: <FaCarCrash /> },
              { id: 'analytics', label: 'Business Analytics', icon: <FaChartLine /> },
              { id: 'system', label: 'System Monitor', icon: <FaCogs /> }
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`py-4 px-2 border-b-2 font-medium text-sm flex items-center gap-2 transition-colors ${
                  activeTab === tab.id
                    ? 'border-purple-500 text-purple-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
              >
                {tab.icon}
                {tab.label}
              </button>
            ))}
          </nav>
        </div>

        <div className="p-6">
          {activeTab === 'overview' && (
            <div className="grid grid-cols-1 xl:grid-cols-3 gap-8">
              {/* Recent Activities */}
              <div className="xl:col-span-2">
                <h3 className="text-xl font-bold text-gray-900 mb-6">Recent System Activities</h3>
                <div className="bg-gray-50 rounded-xl p-6 max-h-96 overflow-y-auto">
                  {[
                    { type: 'user', message: 'New user registration: John Doe', time: '2 minutes ago' },
                    { type: 'claim', message: 'Claim #CLM-2024-00123 submitted', time: '5 minutes ago' },
                    { type: 'policy', message: 'Policy #POL-2024-00456 activated', time: '10 minutes ago' },
                    { type: 'system', message: 'System backup completed successfully', time: '1 hour ago' },
                    { type: 'user', message: 'User role updated: Jane Smith to Staff', time: '2 hours ago' }
                  ].map((activity, index) => (
                    <RecentActivityItem key={index} activity={activity} />
                  ))}
                </div>
              </div>

              {/* System Status removed per request */}
            </div>
          )}

          {activeTab === 'users' && (
            <div className="space-y-6">
              <div className="flex justify-between items-center">
                <h3 className="text-xl font-bold text-gray-900">User Analytics & Management</h3>
                <button
                  onClick={() => navigate('/admin/users')}
                  className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors"
                >
                  Manage Users
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="bg-blue-50 border border-blue-200 rounded-xl p-6">
                  <h4 className="font-bold text-blue-900 mb-4">User Distribution</h4>
                  <div className="space-y-3">
                    <div className="flex justify-between">
                      <span className="text-blue-700">Customers</span>
                      <span className="font-bold text-blue-900">
                        {dashboardData.users.filter(u => u.role === 'customer').length}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-blue-700">Staff</span>
                      <span className="font-bold text-blue-900">
                        {dashboardData.users.filter(u => u.role === 'staff').length}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-blue-700">Admins</span>
                      <span className="font-bold text-blue-900">
                        {dashboardData.users.filter(u => u.role === 'admin').length}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="bg-green-50 border border-green-200 rounded-xl p-6">
                  <h4 className="font-bold text-green-900 mb-4">User Status</h4>
                  <div className="space-y-3">
                    <div className="flex justify-between">
                      <span className="text-green-700">Active Users</span>
                      <span className="font-bold text-green-900">
                        {dashboardData.users.filter(u => u.isActive).length}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-green-700">Pending Approval</span>
                      <span className="font-bold text-green-900">
                        {dashboardData.users.filter(u => !u.isActive).length}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="bg-purple-50 border border-purple-200 rounded-xl p-6">
                  <h4 className="font-bold text-purple-900 mb-4">Recent Registrations</h4>
                  <div className="space-y-2">
                    {dashboardData.users
                      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
                      .slice(0, 3)
                      .map((user, index) => (
                        <div key={index} className="text-sm">
                          <p className="font-medium text-purple-900">{user.fullName}</p>
                          <p className="text-purple-700">{new Date(user.createdAt).toLocaleDateString()}</p>
                        </div>
                      ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'analytics' && (
            <div className="space-y-6">
              <h3 className="text-xl font-bold text-gray-900">Business Analytics & Insights</h3>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="bg-white border border-gray-200 rounded-xl p-6">
                  <h4 className="font-bold text-gray-900 mb-4">Revenue Analytics</h4>
                  <div className="space-y-3">
                    <div className="flex justify-between">
                      <span className="text-gray-600">Total Revenue</span>
                      <span className="font-bold text-green-600">
                        ${stats.totalRevenue.toLocaleString()}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Average Policy Value</span>
                      <span className="font-bold">
                        ${dashboardData.policies.length > 0 ? 
                          (stats.totalRevenue / dashboardData.policies.length).toFixed(2) : '0'}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Claims Ratio</span>
                      <span className="font-bold text-red-600">
                        {dashboardData.policies.length > 0 ? 
                          ((dashboardData.claims.length / dashboardData.policies.length) * 100).toFixed(1) : '0'}%
                      </span>
                    </div>
                  </div>
                </div>

                <div className="bg-white border border-gray-200 rounded-xl p-6">
                  <h4 className="font-bold text-gray-900 mb-4">Policy Distribution</h4>
                  <div className="space-y-3">
                    {Object.entries(analyticsData.policyDistribution).map(([type, count]) => (
                      <div key={type} className="flex justify-between">
                        <span className="text-gray-600">{type}</span>
                        <span className="font-bold">{count}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Add more tab content as needed */}
        </div>
      </div>
    </div>
  );
};

export default AdvancedAdminDashboard;
