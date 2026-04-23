import { useState, useEffect } from 'react';
import { 
  FaUsers, 
  FaCarCrash,
  FaArrowRight,
  FaChartBar,
} from 'react-icons/fa';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { API_BASE } from '../../api/auth';
import { migrateAuthData } from '../../utils/migrateAuth';

const AdminDashboard = ({ user }) => {
  const navigate = useNavigate();
  const [stats, setStats] = useState({
    totalUsers: 0,
    activeUsers: 0,
    activePolicies: 0,
    totalRevenue: 0,
    pendingClaims: 0,
    recentAccidents: 0
  });
  
  const [loading, setLoading] = useState(true);

  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good morning';
    if (hour < 17) return 'Good afternoon';
    return 'Good evening';
  };

  useEffect(() => {
    migrateAuthData();
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    setLoading(true);
    try {
      const userObj = JSON.parse(localStorage.getItem('user') || '{}');
      const token = userObj.access_token || userObj.token || localStorage.getItem('token');
      
      console.log('🔍 Admin Dashboard: Fetching data...');
      console.log('🔑 Token found:', !!token);
      
      if (!token) {
        throw new Error('No authentication token found');
      }
      
      const headers = { Authorization: `Bearer ${token}` };
      const response = await axios.get(`${API_BASE}/admin/dashboard-stats`, { headers });
      
      console.log('📊 Dashboard API Response:', response.data);
      
      if (response.data.success) {
        const data = response.data.data;
        
        console.log('✅ Real data received:', {
          totalUsers: data.totalUsers,
          activeUsers: data.activeUsers,
          totalRevenue: data.totalRevenue,
          totalContracts: data.totalContracts
        });
        setStats({
          totalUsers: data.totalUsers || 0,
          activeUsers: data.activeUsers || 0,
          activePolicies: data.activePolicies || 0,
          totalRevenue: data.totalRevenue || 0,
          pendingClaims: data.pendingClaims || 0,
          recentAccidents: data.recentAccidents || 0
        });
        
        console.log('✅ Stats updated successfully');
      } else {
        throw new Error(response.data.error_msg || 'Failed to fetch dashboard data');
      }
    } catch (error) {
      console.error('❌ Failed to fetch dashboard data:', error);
      console.error('❌ Error details:', error.response?.data);
      setStats({
        totalUsers: 0,
        activeUsers: 0,
        activePolicies: 0,
        totalRevenue: 0,
        pendingClaims: 0,
        recentAccidents: 0
      });
    } finally {
      setLoading(false);
    }
  };

  const StatCard = ({ title, value, icon: Icon, color, onClick, subtitle, prominent = false }) => (
    <div 
      onClick={onClick}
      className={`p-4 sm:p-6 rounded-xl shadow-sm border cursor-pointer transition-transform duration-200 group ${prominent ? 'bg-gradient-to-r from-indigo-50 to-white border-indigo-200 shadow-lg transform scale-101 h-36' : 'bg-white border-gray-100 hover:shadow-lg hover:-translate-y-1 h-28'}`}
    >
      <div className="flex items-center h-full gap-4">
        <div className={`flex items-center justify-center rounded-full flex-shrink-0 transition-colors duration-200 ${prominent ? 'w-16 h-16 text-2xl' : 'w-14 h-14 text-xl'} ${
          color === 'blue' ? (prominent ? 'bg-blue-100 text-blue-700' : 'bg-blue-50 text-blue-600') :
          color === 'green' ? (prominent ? 'bg-green-100 text-green-700' : 'bg-green-50 text-green-600') :
          color === 'red' ? (prominent ? 'bg-red-100 text-red-700' : 'bg-red-50 text-red-600') :
          color === 'yellow' ? (prominent ? 'bg-yellow-100 text-yellow-700' : 'bg-yellow-50 text-yellow-600') :
          (prominent ? 'bg-purple-100 text-purple-700' : 'bg-purple-50 text-purple-600')
        }`}>
          <Icon className="" />
        </div>
        <div className="flex-1 min-w-0">
          <p className={`text-sm font-medium truncate ${prominent ? 'text-gray-700' : 'text-gray-600'}`}>{title}</p>
          <div className="flex items-baseline gap-2">
            <p className={`font-bold ${prominent ? 'text-3xl text-gray-900' : 'text-2xl text-gray-900'}`}>{value}</p>
            {subtitle && <p className="text-xs text-gray-500">{subtitle}</p>}
          </div>
        </div>
      </div>
    </div>
  );

  const QuickActionCard = ({ icon, title, description, onClick, color = "blue", count = 0, highlight = false }) => (
    <button
      onClick={onClick}
      className={`p-4 sm:p-6 rounded-xl shadow-sm border transition-all duration-200 text-left w-full group flex items-center ${highlight ? 'bg-red-50 border-red-200 hover:shadow-lg transform hover:-translate-y-1' : 'bg-white border-gray-100 hover:shadow-md hover:border-gray-200'}`}
    >
      <div className={`w-12 h-12 rounded-lg flex items-center justify-center transition-colors duration-200 flex-shrink-0 mr-4 ${
        color === 'blue' ? 'bg-blue-50 text-blue-600 group-hover:bg-blue-100' :
        color === 'green' ? 'bg-green-50 text-green-600 group-hover:bg-green-100' :
        color === 'red' ? 'bg-red-50 text-red-600 group-hover:bg-red-100' :
        color === 'indigo' ? 'bg-indigo-50 text-indigo-600 group-hover:bg-indigo-100' :
        'bg-purple-50 text-purple-600 group-hover:bg-purple-100'
      }`}>{icon}</div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center justify-between gap-4">
          <div className="min-w-0">
            <h3 className="font-semibold text-gray-900 truncate">{title}</h3>
            <p className="text-gray-600 text-sm truncate">{description}</p>
          </div>
          <div className="flex items-center gap-2">
            {count > 0 && (
              <span className={`inline-flex items-center px-2 py-0.5 text-xs font-medium rounded-full ${highlight ? 'bg-yellow-100 text-yellow-800' : 'bg-gray-100 text-gray-800'}`}>
                {count}
              </span>
            )}
            <FaArrowRight className="text-gray-400 group-hover:text-gray-600 transition-colors duration-200 flex-shrink-0" />
          </div>
        </div>
      </div>
    </button>
  );

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
          <p className="text-gray-600 mt-3 text-sm">Loading dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 lg:px-8 py-8">

        {/* Welcome banner (below navbar) */}
        <div className="mb-6">
          <h2 className="text-2xl font-semibold text-gray-900">Welcome, {user?.fullName || 'Administrator'}.</h2>
          <p className="text-sm text-gray-600">This dashboard provides a concise overview of system performance, outstanding items, and operational alerts requiring your attention.</p>
        </div>

        {/* Hero Pending Claims - full width and prominent */}
        <div className="mb-8">
          <div className="w-full rounded-2xl bg-gradient-to-r from-red-600 to-red-500 text-white p-6 sm:p-8 shadow-xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="w-16 h-16 rounded-xl bg-white/20 flex items-center justify-center text-white text-2xl">
                <FaCarCrash />
              </div>
              <div>
                <p className="text-sm uppercase tracking-wide opacity-90">Pending Claims</p>
                <p className="text-4xl sm:text-5xl font-extrabold leading-tight">{stats.pendingClaims.toLocaleString()}</p>
                <p className="mt-1 text-sm opacity-90">{stats.recentAccidents} recent accidents — requires review</p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              {stats.pendingClaims > 0 && (
                <span className="inline-flex items-center px-3 py-1 rounded-full bg-white text-red-600 font-semibold">High Priority</span>
              )}
              <button
                onClick={() => navigate('/admin/accidents')}
                className="px-4 py-2 bg-white text-red-600 rounded-lg font-semibold shadow hover:brightness-95"
              >
                Review Claims
              </button>
            </div>
          </div>
        </div>

        {/* Key Metrics - secondary small stats */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
          <StatCard
            title="Total Users"
            value={stats.totalUsers.toLocaleString()}
            icon={FaUsers}
            color="blue"
            onClick={() => navigate('/admin/users')}
            subtitle={`${stats.activeUsers} active`}
          />

          

          <StatCard
            title="Recent Accidents"
            value={stats.recentAccidents.toLocaleString()}
            icon={FaCarCrash}
            color="yellow"
            onClick={() => navigate('/admin/accidents')}
            subtitle={`${stats.pendingClaims} pending`}
          />
        </div>

        {/* Quick Actions - Streamlined */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 mb-8">
          <h2 className="text-lg font-semibold text-gray-900 mb-6">Quick Actions</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <QuickActionCard
              icon={<FaUsers />}
              title="Manage Users"
              description="View and manage system users"
              onClick={() => navigate('/admin/users')}
              color="blue"
            />
            {/* Policy Management quick action removed per request */}
            <QuickActionCard
              icon={<FaCarCrash />}
              title="Pending Claims"
              description={stats.pendingClaims > 0 ? 'Review and process new claims' : 'No pending claims'}
              onClick={() => navigate('/admin/accidents')}
              color="red"
              count={stats.pendingClaims}
              highlight={stats.recentAccidents > 0}
            />
            <QuickActionCard
              icon={<FaChartBar />}
              title="View Analytics"
              description="System analytics and reports"
              onClick={() => navigate('/admin/analytics')}
              color="indigo"
            />
          </div>
        </div>

        {/* System Status removed per request */}
      </div>
    </div>
  );
};

export default AdminDashboard;
