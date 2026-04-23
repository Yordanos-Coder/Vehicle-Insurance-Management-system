import { useState, useEffect } from 'react';
import { 
  FaFileContract, 
  FaCarCrash, 
  FaExclamationTriangle,
  FaArrowUp,
  FaArrowDown,
  FaCalendarAlt,
  FaShieldAlt,
  FaUserTie,
  FaSync,
  FaCheckCircle,
  FaUsers,
  FaDollarSign,
  FaEye,
  FaEdit
} from 'react-icons/fa';
import { useNavigate } from 'react-router-dom';
import api from '../../api';

const StaffDashboard = ({ user }) => {
  const navigate = useNavigate();
  const [dashboardData, setDashboardData] = useState({
    contracts: [],
    claims: [],
    customers: [],
    paymentReminders: [],
    notifications: []
  });
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [stats, setStats] = useState({
    totalContracts: 0,
    pendingReviews: 0,
    activeClaims: 0,
    totalCustomers: 0,
    monthlyRevenue: 0,
    completedTasks: 0,
    todaysTasks: 0,
    avgProcessingTime: 0,
    paymentReminders: 0,
    overduePayments: 0,
    recentActivity: 0
  });

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async (isRefresh = false) => {
    if (isRefresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }
    
    try {

      const [contractsRes, customersRes, paymentRemindersRes] = await Promise.allSettled([
        api.get('/staff/contracts'),
        api.get('/staff/customers'),
        api.get('/payment-reminders/staff')
      ]);

      const contracts = contractsRes.status === 'fulfilled' ? contractsRes.value.data.data?.contracts || [] : [];
      const customers = customersRes.status === 'fulfilled' ? customersRes.value.data.data?.customers || [] : [];
      const paymentReminders = paymentRemindersRes.status === 'fulfilled' ? paymentRemindersRes.value.data.data || [] : [];

      setDashboardData({ 
        contracts, 
        customers, 
        paymentReminders,
        claims: [],
        notifications: []
      });
      const today = new Date();
      const todayStart = new Date(today.getFullYear(), today.getMonth(), today.getDate());
      const thisMonth = new Date(today.getFullYear(), today.getMonth(), 1);
      
      setStats({
        totalContracts: contracts?.length || 0,
        pendingReviews: contracts?.filter(c => c.status === 'pending' || c.status === 'under_review')?.length || 0,
        activeClaims: 0,
        totalCustomers: customers?.length || 0,
        monthlyRevenue: contracts?.filter(c => new Date(c.createdAt) >= thisMonth)
          ?.reduce((sum, c) => sum + (c.premiumAmount || 0), 0) || 0,
        completedTasks: contracts?.filter(c => c.status === 'active')?.length || 0,
        todaysTasks: contracts?.filter(c => new Date(c.createdAt) >= todayStart)?.length || 0,
        avgProcessingTime: 2.5,
        paymentReminders: paymentReminders?.filter(r => r.status !== 'paid')?.length || 0,
        overduePayments: paymentReminders?.filter(r => new Date(r.dueDate) < new Date() && r.status !== 'paid')?.length || 0,
        recentActivity: contracts?.filter(c => new Date(c.updatedAt) >= new Date(Date.now() - 24 * 60 * 60 * 1000))?.length || 0
      });
    } catch (error) {
      console.error('Failed to fetch dashboard data:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const StatCard = ({ title, value, icon: Icon, onClick, trend, color = 'blue', subtitle, priority = false }) => (
    <div
      onClick={onClick}
      className={`group bg-white p-6 rounded-xl border cursor-pointer transition-all duration-300 hover:shadow-lg ${
        priority 
          ? 'border-orange-200 bg-gradient-to-br from-orange-50 to-yellow-50' 
          : 'border-gray-100 hover:border-gray-200'
      }`}
    >
      <div className="flex items-center justify-between">
        <div className="flex-1">
          <div className="flex items-center space-x-3 mb-3">
            <div className={`w-12 h-12 flex items-center justify-center rounded-lg ${
              priority 
                ? 'bg-orange-100 text-orange-600' 
                : `bg-${color}-100 text-${color}-600`
            }`}>
              <Icon className="text-lg" />
            </div>
            {priority && (
              <span className="px-2 py-1 bg-orange-100 text-orange-700 text-xs font-medium rounded-full">
                Priority
              </span>
            )}
          </div>
          <h3 className="text-sm font-medium text-gray-600 mb-1">{title}</h3>
          <p className="text-2xl font-bold text-gray-900">{value}</p>
          {subtitle && <p className="text-xs text-gray-500 mt-1">{subtitle}</p>}
        </div>
        {typeof trend === 'number' && (
          <div className={`flex items-center space-x-1 px-2 py-1 rounded-full text-xs font-medium ${
            trend >= 0 ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-700'
          }`}>
            {trend >= 0 ? <FaArrowUp className="w-3 h-3" /> : <FaArrowDown className="w-3 h-3" />}
            <span>{Math.abs(trend)}%</span>
          </div>
        )}
      </div>
    </div>
  );

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-96">
        <div className="text-center">
          <div className="relative">
            <div className="animate-spin rounded-full h-16 w-16 border-4 border-blue-200 border-t-blue-600 mx-auto"></div>
            <div className="absolute inset-0 flex items-center justify-center">
              <FaUserTie className="text-blue-600 text-lg" />
            </div>
          </div>
          <p className="text-gray-600 mt-4 font-medium">Loading Staff Dashboard...</p>
          <p className="text-gray-500 text-sm mt-1">Preparing your workspace</p>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-gray-50 min-h-full">
      <div className="max-w-7xl mx-auto px-6 py-8">
        
        {/* Header */}
        <div className="mb-8">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
            <div>
              <h1 className="text-3xl font-bold text-gray-900 mb-2">
                Staff Dashboard
              </h1>
              <p className="text-gray-600">
                Welcome back, {user?.fullName || 'Staff Member'}. Here's your workload overview.
              </p>
            </div>
            <div className="flex items-center space-x-3">
              <button 
                onClick={() => fetchDashboardData(true)}
                disabled={refreshing}
                className="flex items-center space-x-2 px-4 py-2 bg-white border border-gray-200 rounded-lg hover:shadow-md transition-all duration-300 disabled:opacity-50"
              >
                <FaSync className={`text-gray-500 ${refreshing ? 'animate-spin' : ''}`} />
                <span className="text-sm font-medium text-gray-700">
                  {refreshing ? 'Refreshing...' : 'Refresh'}
                </span>
              </button>
              <div className="flex items-center space-x-2 px-3 py-2 bg-blue-50 border border-blue-200 rounded-lg">
                <FaCalendarAlt className="text-blue-600" />
                <span className="text-sm font-medium text-blue-800">
                  {new Date().toLocaleDateString('en-US', { 
                    weekday: 'short', 
                    month: 'short', 
                    day: 'numeric' 
                  })}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Search and Filter Bar removed as requested */}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Main Content Area */}
          <div className="lg:col-span-2 space-y-8">
            
            {/* Key Metrics */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              <StatCard
                title="Total Contracts"
                value={(stats.totalContracts || 0).toLocaleString()}
                subtitle="Active policies managed"
                icon={FaFileContract}
                onClick={() => navigate('/staff/contracts')}
                trend={3}
                color="blue"
              />
              <StatCard
                title="Pending Reviews"
                value={stats.pendingReviews || 0}
                subtitle="Awaiting your attention"
                icon={FaExclamationTriangle}
                onClick={() => navigate('/staff/contracts?status=pending')}
                priority={stats.pendingReviews > 0}
                color="yellow"
              />
              <StatCard
                title="Remined Payment"
                value={stats.paymentReminders || 0}
                subtitle="Outstanding payments"
                icon={FaDollarSign}
                onClick={() => navigate('/staff/payment-reminders')}
                priority={stats.overduePayments > 0}
                color="red"
              />
            </div>

            {/* Quick Actions removed to avoid duplication */}

            {/* Recent Contracts */}
            <div className="bg-white rounded-2xl border border-gray-100 p-6 shadow-sm">
                <div className="flex items-center justify-between mb-6">
                <div>
                  <h3 className="text-lg font-semibold text-gray-900">Recent Contracts</h3>
                  <p className="text-sm text-gray-500">Latest policy applications</p>
                </div>
                <button 
                  onClick={() => navigate('/staff/contracts')} 
                  className="text-sm font-medium text-blue-600 hover:text-blue-700 transition-colors duration-300"
                >
                  View All Contracts →
                </button>
              </div>
              <div className="space-y-4">
                {dashboardData.contracts.slice(0, 5).map(contract => (
                  <div key={contract._id} className="flex items-center justify-between p-4 bg-gray-50 rounded-xl hover:bg-gray-100 transition-colors duration-300 cursor-pointer group">
                    <div className="flex items-center space-x-4">
                      <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center">
                        <FaShieldAlt className="text-blue-600" />
                      </div>
                      <div>
                        <p className="font-medium text-gray-900">{contract.ownerDetails?.fullName || contract.customerId?.fullName || 'Unknown Customer'}</p>
                        <p className="text-sm text-gray-500">
                          {contract.vehicleDetails?.make} {contract.vehicleDetails?.model} • 
                          {contract.vehicleDetails?.plateNumber || 'No Plate'}
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-medium ${
                        contract.status === 'active' ? 'bg-green-100 text-green-800' :
                        contract.status === 'pending' || contract.status === 'under_review' ? 'bg-yellow-100 text-yellow-800' :
                        contract.status === 'payment_pending' ? 'bg-blue-100 text-blue-800' :
                        contract.status === 'draft' ? 'bg-gray-100 text-gray-800' :
                        'bg-gray-100 text-gray-800'
                      }`}>
                        {contract.status?.replace('_', ' ').toUpperCase()}
                      </span>
                      <p className="text-xs text-gray-500 mt-1">{new Date(contract.createdAt).toLocaleDateString()}</p>
                      <div className="opacity-0 group-hover:opacity-100 transition-opacity duration-300 mt-2">
                        <div className="flex space-x-2">
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              navigate(`/staff/contracts/${contract._id}`);
                            }}
                            className="p-1 text-blue-600 hover:bg-blue-100 rounded"
                            title="View Contract"
                          >
                            <FaEye className="w-3 h-3" />
                          </button>
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              navigate(`/staff/contracts/${contract._id}/edit`);
                            }}
                            className="p-1 text-green-600 hover:bg-green-100 rounded"
                            title="Edit Contract"
                          >
                            <FaEdit className="w-3 h-3" />
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
                {dashboardData.contracts.length === 0 && (
                  <div className="text-center py-8">
                    <FaFileContract className="text-4xl text-gray-300 mx-auto mb-3" />
                    <p className="text-gray-500 mb-2">No contracts found</p>
                    <button
                      onClick={() => navigate('/staff/contracts/create')}
                      className="text-blue-600 hover:text-blue-700 text-sm font-medium"
                    >
                      Create your first contract
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Right Sidebar */}
          <div className="space-y-6">
            
            {/* Performance Overview removed per request */}

            {/* Priority Tasks */}
            <div className="bg-white rounded-2xl border border-gray-100 p-6 shadow-sm">
              <h3 className="text-lg font-semibold text-gray-900 mb-6">Priority Tasks</h3>
              <div className="space-y-4">
                {(stats.pendingReviews || 0) > 0 && (
                  <div className="p-4 bg-gradient-to-r from-yellow-50 to-orange-50 border border-yellow-200 rounded-xl">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-3">
                        <div className="w-8 h-8 bg-yellow-100 rounded-full flex items-center justify-center">
                          <FaExclamationTriangle className="text-yellow-600 text-sm" />
                        </div>
                        <div>
                          <p className="font-medium text-yellow-800">{stats.pendingReviews || 0} Contracts Need Review</p>
                          <p className="text-sm text-yellow-600">Urgent attention required</p>
                        </div>
                      </div>
                      <button 
                        onClick={() => navigate('/staff/contracts?status=pending')} 
                        className="px-3 py-1 bg-yellow-600 text-white text-sm font-medium rounded-lg hover:bg-yellow-700 transition-colors duration-300"
                      >
                        Review
                      </button>
                    </div>
                  </div>
                )}
                
                {(stats.paymentReminders || 0) > 0 && (
                  <div className="p-4 bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-200 rounded-xl">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-3">
                        <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center">
                          <FaDollarSign className="text-blue-600 text-sm" />
                        </div>
                        <div>
                          <p className="font-medium text-blue-800">{stats.paymentReminders || 0} Payment Reminders</p>
                          <p className="text-sm text-blue-600">
                            {stats.overduePayments > 0 ? `${stats.overduePayments} overdue` : 'Outstanding payments'}
                          </p>
                        </div>
                      </div>
                      <button 
                        onClick={() => navigate('/staff/payment-reminders')} 
                        className="px-3 py-1 bg-blue-600 text-white text-sm font-medium rounded-lg hover:bg-blue-700 transition-colors duration-300"
                      >
                        Manage
                      </button>
                    </div>
                  </div>
                )}
                
                {(stats.activeClaims || 0) > 0 && (
                  <div className="p-4 bg-gradient-to-r from-red-50 to-pink-50 border border-red-200 rounded-xl">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-3">
                        <div className="w-8 h-8 bg-red-100 rounded-full flex items-center justify-center">
                          <FaCarCrash className="text-red-600 text-sm" />
                        </div>
                        <div>
                          <p className="font-medium text-red-800">{stats.activeClaims || 0} Claims to Process</p>
                          <p className="text-sm text-red-600">Awaiting your action</p>
                        </div>
                      </div>
                      <button 
                        onClick={() => navigate('/staff/claims')} 
                        className="px-3 py-1 bg-red-600 text-white text-sm font-medium rounded-lg hover:bg-red-700 transition-colors duration-300"
                      >
                        Process
                      </button>
                    </div>
                  </div>
                )}
                
                {(stats.pendingReviews || 0) === 0 && (stats.activeClaims || 0) === 0 && (stats.paymentReminders || 0) === 0 && (
                  <div className="text-center py-8">
                    <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
                      <FaCheckCircle className="text-2xl text-green-600" />
                    </div>
                    <p className="font-medium text-gray-900 mb-1">All Caught Up!</p>
                    <p className="text-sm text-gray-500">No urgent tasks at the moment</p>
                  </div>
                )}
              </div>
            </div>

            {/* Recent Customers */}
            <div className="bg-white rounded-2xl border border-gray-100 p-6 shadow-sm">
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-lg font-semibold text-gray-900">Recent Customers</h3>
                <button 
                  onClick={() => navigate('/staff/customers')} 
                  className="text-sm font-medium text-blue-600 hover:text-blue-700 transition-colors duration-300"
                >
                  View All →
                </button>
              </div>
              <div className="space-y-3">
                {dashboardData.customers.slice(0, 4).map(customer => (
                  <div key={customer._id} className="flex items-center space-x-3 p-3 rounded-lg hover:bg-gray-50 transition-colors cursor-pointer">
                    <div className="w-8 h-8 bg-gray-100 rounded-full flex items-center justify-center">
                      <FaUsers className="text-gray-600 text-sm" />
                    </div>
                    <div className="flex-1">
                      <p className="font-medium text-gray-900 text-sm">{customer.fullName}</p>
                      <p className="text-xs text-gray-500">{customer.email}</p>
                    </div>
                  </div>
                ))}
                {dashboardData.customers.length === 0 && (
                  <div className="text-center py-4">
                    <FaUsers className="text-2xl text-gray-300 mx-auto mb-2" />
                    <p className="text-sm text-gray-500">No customers yet</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default StaffDashboard;
