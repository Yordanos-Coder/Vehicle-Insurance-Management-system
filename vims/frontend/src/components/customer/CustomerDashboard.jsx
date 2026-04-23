import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  FaShieldAlt,
  FaCarCrash,
  FaCreditCard,
  FaCar,
  FaFileContract,
  FaCheckCircle,
  FaExclamationTriangle,
  FaBullhorn
} from 'react-icons/fa';
import api from '../../api';
import PaymentReminderNotifications from '../payments/PaymentReminderNotifications';
import CustomerNotices from './CustomerNotices';
import InAppNotifications from './InAppNotifications';

const CustomerDashboard = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [dashboardData, setDashboardData] = useState({ 
    contracts: [], 
    claims: [], 
    notifications: [],
    paymentReminders: []
  });
  const [noticesCount, setNoticesCount] = useState(0);
  const [showPaymentSuccess, setShowPaymentSuccess] = useState(false);
  const [showDebug, setShowDebug] = useState(false);

  useEffect(() => {
    // Check if user just completed a payment
    const urlParams = new URLSearchParams(window.location.search);
    if (urlParams.get('payment') === 'success') {
      setShowPaymentSuccess(true);
      // Clear the URL parameter
      window.history.replaceState({}, '', '/customer/dashboard');
      // Hide success message after 10 seconds
      setTimeout(() => setShowPaymentSuccess(false), 10000);
    }
  }, []);

  useEffect(() => {
    let mounted = true;
    const fetchData = async () => {
      try {
        console.log('🔍 Fetching dashboard data...');
        const token = localStorage.getItem('token');
        const userInfo = localStorage.getItem('userInfo');
        console.log('🔑 Token exists:', !!token);
        console.log('👤 User info:', userInfo ? JSON.parse(userInfo) : 'No user info');
        
        const res = await api.get('/customers/dashboard');
        if (!mounted) return;
        const responseData = res.data?.data || res.data || {};
        // Support alternate response shapes (some endpoints return different keys)
        responseData.paymentReminders = responseData.paymentReminders || responseData.reminders || responseData.payment_reminders || [];
        responseData.claims = responseData.claims || responseData.accidents || responseData.customerClaims || [];
        responseData.contracts = responseData.contracts || responseData.policies || responseData.customerContracts || [];
        console.log('📊 Dashboard API Response:', res.data);
        console.log('🔧 Normalized dashboardData (pre-set):', responseData);
        console.log('💰 Payment Reminders:', responseData.paymentReminders);
        
        // Filter out paid reminders on the frontend as well
        const unpaidReminders = (responseData.paymentReminders || []).filter(
          reminder => {
            const status = (reminder.status || '').toString().toLowerCase();
            return status !== 'paid' && status !== 'cancelled' && status !== 'closed';
          }
        );
        
        console.log('💳 Unpaid Reminders:', unpaidReminders.length);
        
        setDashboardData({
          contracts: responseData.contracts || [],
          claims: responseData.claims || [],
          notifications: responseData.notifications || [],
          paymentReminders: unpaidReminders
        });
      } catch (e) {
        console.error('❌ Failed to load dashboard data', e);

        setDashboardData({
          contracts: [],
          claims: [],
          notifications: [],
          paymentReminders: []
        });
      } finally {
        if (mounted) setLoading(false);
      }
    };
    fetchData();
    
    // Auto-refresh dashboard every 30 seconds to catch payment updates
    const refreshInterval = setInterval(() => {
      console.log('🔄 Auto-refreshing dashboard...');
      fetchData();
    }, 30000);
    
    return () => { 
      mounted = false;
      clearInterval(refreshInterval);
    };
  }, []);

  const stats = {
    activeContracts: dashboardData.contracts?.length || 0,
    pendingClaims: (() => {
      const arr = dashboardData.claims || [];
      const byStatus = arr.filter(c => {
        const s = (c.status || '').toString().toLowerCase();
        return s === 'pending' || s === 'open' || s === 'awaiting' || s === 'in review';
      }).length;
      return byStatus > 0 ? byStatus : arr.length || 0;
    })(),
    duePayments: (() => {
      const arr = dashboardData.contracts || [];
      return arr.filter(c => {
        const s = (c.status || '').toString().toLowerCase();
        return s.includes('pending') || s.includes('due') || s.includes('payment');
      }).length || 0;
    })(),
    totalVehicles: dashboardData.contracts?.reduce((acc, c) => acc + (c.vehicles?.length || 0), 0) || 0,
    // Only count unpaid reminders (already filtered when setting state)
    paymentReminders: dashboardData.paymentReminders?.length || 0,
    overduePayments: dashboardData.paymentReminders?.filter(r => r.isOverdue).length || 0,
    notices: noticesCount
  };

  // Function to manually refresh dashboard
  const refreshDashboard = async () => {
    setLoading(true);
    try {
      console.log('🔄 Manual refresh triggered...');
      const res = await api.get('/customers/dashboard');
      const responseData = res.data?.data || res.data || {};
      responseData.paymentReminders = responseData.paymentReminders || responseData.reminders || responseData.payment_reminders || [];
      responseData.claims = responseData.claims || responseData.accidents || responseData.customerClaims || [];
      responseData.contracts = responseData.contracts || responseData.policies || responseData.customerContracts || [];

      // Filter out paid reminders conservatively
      const unpaidReminders = (responseData.paymentReminders || []).filter(r => {
        const status = (r.status || '').toString().toLowerCase();
        return status !== 'paid' && status !== 'cancelled' && status !== 'closed';
      });

      setDashboardData({
        contracts: responseData.contracts || [],
        claims: responseData.claims || [],
        notifications: responseData.notifications || [],
        paymentReminders: unpaidReminders
      });
      console.log('✅ dashboardData set:', {
        contracts: (responseData.contracts || []).length,
        claims: (responseData.claims || []).length,
        paymentReminders: unpaidReminders.length
      });
      
      console.log('✅ Dashboard refreshed successfully');
    } catch (e) {
      console.error('❌ Failed to refresh dashboard', e);
    } finally {
      setLoading(false);
    }
  };

  const StatCard = ({ title, value, icon: Icon, color, onClick }) => (
    <div
      onClick={onClick}
      className="bg-white rounded-2xl shadow-md border border-gray-100 p-5 cursor-pointer hover:shadow-xl transition-all duration-300 group"
    >
      <div className="flex items-center justify-between">
        <div className="flex-1">
          <div className="text-4xl font-bold text-gray-900 mb-2">
            {typeof value === 'number' ? value.toLocaleString() : value}
          </div>
          <div className="text-sm text-gray-500 font-medium">{title}</div>
        </div>
        <div className="flex-shrink-0 ml-4">
          <div className={`w-16 h-16 rounded-2xl flex items-center justify-center ${color} bg-opacity-10 group-hover:bg-opacity-20 transition-all duration-300`}>
            <Icon className={`text-3xl ${color.replace('bg-', 'text-')}`} />
          </div>
        </div>
      </div>
    </div>
  );

  const ActionCard = ({ title, description, icon: Icon, color, onClick, badge }) => (
    <div 
      onClick={onClick}
      className="bg-white rounded-lg shadow-md border border-gray-200 p-6 cursor-pointer hover:shadow-lg transition-shadow relative"
    >
      {badge && (
        <div className="absolute top-4 right-4">
          <span className="bg-red-500 text-white text-xs px-2 py-1 rounded-full">{badge}</span>
        </div>
      )}
      <div className={`p-3 rounded-lg ${color} bg-opacity-10 inline-block mb-4`}>
        <Icon className={`text-xl ${color.replace('bg-', 'text-')}`} />
      </div>
      <h3 className="font-semibold text-gray-900 mb-2">{title}</h3>
      <p className="text-sm text-gray-600">{description}</p>
    </div>
  );

  const ActivityItem = ({ icon: Icon, title, description, time, status, onClick }) => (
    <div 
      onClick={onClick}
      className="flex items-start space-x-3 p-3 rounded-lg hover:bg-gray-50 transition-colors cursor-pointer"
    >
      <div className={`p-2 rounded-lg ${
        status === 'success' ? 'bg-green-100 text-green-600' :
        status === 'warning' ? 'bg-yellow-100 text-yellow-600' :
        status === 'error' ? 'bg-red-100 text-red-600' :
        'bg-blue-100 text-blue-600'
      }`}>
        <Icon className="text-sm" />
      </div>
      <div className="flex-1">
        <p className="font-medium text-gray-900">{title}</p>
        <p className="text-sm text-gray-600">{description}</p>
        <p className="text-xs text-gray-400 mt-1">{time}</p>
      </div>
    </div>
  );

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gray-50">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-4 border-blue-600 border-t-transparent mx-auto mb-4"></div>
          <p className="text-gray-600">Loading dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Greeting */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold text-gray-900">Welcome back</h1>
          <p className="text-sm text-gray-500">Here's what's happening with your account</p>
        </div>
        <div className="text-sm text-gray-500">Last refresh: {new Date().toLocaleTimeString()}</div>
      </div>
      {/* Payment Success Banner */}
      {showPaymentSuccess && (
        <div className="bg-gradient-to-r from-green-500 to-green-600 rounded-lg p-6 text-white shadow-lg animate-fade-in">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <div className="bg-white bg-opacity-20 p-3 rounded-full">
                <FaCheckCircle className="text-2xl" />
              </div>
              <div>
                <h3 className="text-xl font-bold mb-1">Payment Successful!</h3>
                <p className="text-green-100">
                  Your payment has been processed successfully. The dashboard will refresh automatically.
                </p>
              </div>
            </div>
            <button
              onClick={() => setShowPaymentSuccess(false)}
              className="text-white hover:text-green-100 transition-colors"
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        </div>
      )}

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="My Insured Vehicle"
          value={stats.activeContracts}
          icon={FaShieldAlt}
          color="bg-blue-500"
          onClick={() => navigate('/customer/contracts')}
        />
        <StatCard
          title="My Claims"
          value={stats.pendingClaims}
          icon={FaCarCrash}
          color="bg-orange-500"
          onClick={() => navigate('/customer/claims')}
        />
        <StatCard
          title="Payment Reminders"
          value={stats.paymentReminders}
          icon={FaCreditCard}
          color="bg-red-500"
          onClick={() => navigate('/customer/payment-reminders')}
        />
        <StatCard
          title="Important Notices"
          value={stats.notices}
          icon={FaBullhorn}
          color="bg-purple-500"
          onClick={() => {
            const noticesSection = document.getElementById('notices-section');
            if (noticesSection) {
              noticesSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }
          }}
        />
      </div>


          {/* Quick Actions */}
          <div className="bg-white rounded-lg shadow-md border border-gray-200 p-6">
            <h2 className="text-xl font-bold text-gray-900 mb-4">Quick Actions</h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <ActionCard
                title="New Insurance"
                description="Apply for vehicle insurance"
                icon={FaFileContract}
                color="bg-blue-500"
                onClick={() => navigate('/customer/contracts/create')}
              />
              <ActionCard
                title="Report Accident"
                description="File a claim for damages"
                icon={FaCarCrash}
                color="bg-red-500"
                onClick={() => navigate('/customer/claims/report')}
                badge={stats.pendingClaims > 0 ? stats.pendingClaims : null}
              />
              <ActionCard
                title="Make Payment"
                description="Pay insurance premiums"
                icon={FaCreditCard}
                color="bg-green-500"
                onClick={() => navigate('/customer/payment-reminders')}
                badge={stats.paymentReminders > 0 ? stats.paymentReminders : null}
              />
            </div>
          </div>

          {/* Payment Reminders Alert */}
          {stats.paymentReminders > 0 && (
            <div className="bg-gradient-to-r from-red-500 to-red-600 rounded-lg p-6 text-white">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-4">
                  <div className="bg-white bg-opacity-20 p-3 rounded-full">
                    <FaExclamationTriangle className="text-2xl" />
                  </div>
                  <div>
                    <h3 className="text-xl font-bold mb-1">Payment Reminders</h3>
                    <p className="text-red-100">
                      You have {stats.paymentReminders} outstanding payment reminder{stats.paymentReminders !== 1 ? 's' : ''}
                      {stats.overduePayments > 0 && (
                        <span className="font-semibold"> ({stats.overduePayments} overdue)</span>
                      )}
                    </p>
                  </div>
                </div>
                <div className="flex items-center space-x-3">
                  <button
                    onClick={refreshDashboard}
                    className="bg-white bg-opacity-20 text-white px-4 py-2 rounded-lg font-semibold hover:bg-opacity-30 transition-colors flex items-center space-x-2"
                    title="Refresh to check payment status"
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                    </svg>
                    <span>Refresh</span>
                  </button>
                  <button
                    onClick={() => navigate('/customer/payment-reminders')}
                    className="bg-white text-red-600 px-6 py-2 rounded-lg font-semibold hover:bg-red-50 transition-colors"
                  >
                    View & Pay
                  </button>
                </div>
              </div>
              
              {/* Show recent payment reminders */}
              {dashboardData.paymentReminders && dashboardData.paymentReminders.length > 0 && (
                <div className="mt-4 space-y-2">
                  {(dashboardData.paymentReminders || [])
                    .filter(r => r.status !== 'paid' && r.status !== 'cancelled')
                    .slice(0, 2)
                    .map((reminder) => (
                      <div key={reminder._id} className="bg-white bg-opacity-10 rounded-lg p-3">
                        <div className="flex items-center justify-between">
                          <div>
                            <p className="font-medium">
                              Contract: {reminder.contractId?.contractNumber || `#${reminder.contractId?._id?.slice(-6)}`}
                            </p>
                            <p className="text-sm text-red-100">
                              Due: {new Date(reminder.dueDate).toLocaleDateString()} • 
                              Amount: {reminder.remainingAmount?.toLocaleString()} ETB •
                              Status: {reminder.status}
                            </p>
                          </div>
                          {reminder.isOverdue && (
                            <span className="bg-red-800 text-white text-xs px-2 py-1 rounded-full font-semibold">
                              OVERDUE
                            </span>
                          )}
                        </div>
                      </div>
                    ))}
                </div>
              )}
            </div>
          )}

          {/* Payment Reminder Notifications - Interactive Component */}
          <div className="bg-white rounded-lg shadow-md border border-gray-200 p-6">
            <PaymentReminderNotifications />
          </div>

          {/* In-App Notifications - Payment Completion & Other Alerts */}
          <InAppNotifications />

          {/* Customer Notices - Important Announcements */}
          <div id="notices-section" className="mt-6">
            <CustomerNotices onNoticesCountChange={setNoticesCount} />
          </div>

          {/* Recent Activity removed per request */}

          {/* Vehicle Insurance Overview and Notifications removed per request */}
      </div>
    );
  };

export default CustomerDashboard;
