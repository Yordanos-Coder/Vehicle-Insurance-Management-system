import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  AlertTriangle, 
  Clock, 
  DollarSign, 
  Calendar, 
  FileText, 
  CreditCard, 
  CheckCircle, 
  X,
  Download,
  Phone,
  Mail,
  User,
  ArrowLeft,
  Bell,
  ExternalLink
} from 'lucide-react';
import api from '../../api';

const PaymentReminders = () => {
  const navigate = useNavigate();
  const [reminders, setReminders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedReminder, setSelectedReminder] = useState(null);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [paymentAmount, setPaymentAmount] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('');

  useEffect(() => {
    fetchReminders();
  }, []);

  const fetchReminders = async () => {
    try {
      console.log('🔍 Fetching payment reminders...');
      const token = localStorage.getItem('token');
      const userInfo = localStorage.getItem('userInfo');
      
      if (!token) {
        console.log('❌ No token found, redirecting to login');
        navigate('/login');
        return;
      }

      console.log('🔑 Token exists:', !!token);
      console.log('👤 User info:', userInfo ? JSON.parse(userInfo) : 'No user info');
      console.log('📡 Testing payment reminders endpoint...');
      const response = await api.get('/payment-reminders/customer');
      
      console.log('📡 Response status:', response.status);
      console.log('📋 Full API response:', JSON.stringify(response.data, null, 2));
      
      if (response.data.success) {
        console.log('✅ Payment reminders loaded:', response.data.data?.length || 0);
        console.log('📋 Reminder details:', response.data.data?.map(r => ({
          id: r._id,
          number: r.reminderNumber,
          amount: r.paymentAmount,
          status: r.status,
          dueDate: r.dueDate
        })));
        setReminders(response.data.data || []);
      } else {
        console.error('❌ API returned error:', response.data.message);
        setReminders([]);
      }
      
    } catch (error) {
      console.error('❌ Error fetching reminders:', error);
      console.error('❌ Error response:', error.response?.data);
      
      if (error.response?.status === 401) {
        console.error('❌ Unauthorized - redirecting to login');
        navigate('/login');
        return;
      }
      
      setReminders([]);
    } finally {
      setLoading(false);
    }
  };

  const handleRefresh = async () => {
    await fetchReminders();
  };

  const markReminderViewed = async (reminderId) => {
    try {
      await api.get(`/payment-reminders/${reminderId}`);
    } catch (error) {
      console.error('Error marking reminder as viewed:', error);
    }
  };

  const handlePayment = async (reminderId, amount, method) => {
    try {
      console.log('💳 [handlePayment] Starting payment process');
      console.log('📋 [handlePayment] Payment data:', { reminderId, amount, method });
      
      if (method === 'chapa') {
        console.log('🔵 [handlePayment] Using Chapa payment gateway');
        
        // Get the reminder to access contract ID
        const reminder = reminders.find(r => r._id === reminderId);
        if (!reminder || !reminder.contractId) {
          console.error('❌ [handlePayment] Reminder or contract not found');
          alert('Payment failed: Contract information not found');
          return;
        }
        
        console.log('📄 [handlePayment] Contract ID:', reminder.contractId._id || reminder.contractId);
        
        // Check if we should use test mode
        const useTestMode = window.location.hostname === 'localhost' || 
                           window.location.hostname === '127.0.0.1';
        
        if (useTestMode) {
          console.log('🧪 [handlePayment] Using TEST MODE - simulating payment');
          
          // Simulate payment processing
          const confirmed = window.confirm(
            `TEST MODE PAYMENT\n\n` +
            `This is a simulated payment for testing.\n` +
            `No real money will be charged.\n\n` +
            `Amount: ${parseFloat(amount).toLocaleString()} ETB\n` +
            `Reminder: ${reminder.reminderNumber}\n` +
            `Contract: ${reminder.contractId?.contractNumber || 'N/A'}\n\n` +
            `Click OK to simulate successful payment.`
          );
          
          if (!confirmed) {
            console.log('❌ [handlePayment] Test payment cancelled by user');
            return;
          }
          
          // Simulate payment success
          console.log('✅ [handlePayment] Simulating successful payment...');
          
          // Process the payment through the backend
          const response = await api.post(`/payment-reminders/${reminderId}/pay`, {
            paymentMethod: 'chapa_test',
            amount: parseFloat(amount),
            transactionId: `TEST-${Date.now()}`,
            notes: 'Test mode payment - no real transaction'
          });

          const data = response.data;
          if (data.success) {
            alert('✅ TEST PAYMENT SUCCESSFUL!\n\nThis was a simulated payment.\nYour reminder has been marked as paid.');
            fetchReminders();
            setShowPaymentModal(false);
            setSelectedReminder(null);
            
            // Redirect to success page
            navigate(`/customer/payment-success/test?test=true&amount=${amount}&contract=${reminder.contractId?.contractNumber || 'TEST'}`);
          } else {
            alert(data.message || 'Test payment failed');
          }
          return;
        }
        
        // Real Chapa payment
        const paymentData = {
          contractId: reminder.contractId._id || reminder.contractId,
          amount: parseFloat(amount),
          description: `Payment for reminder ${reminder.reminderNumber}`
        };
        
        console.log('📤 [handlePayment] Sending to Chapa:', paymentData);
        
        const response = await api.post('/payments/chapa/initialize', paymentData);
        
        console.log('✅ [handlePayment] Chapa response:', response.data);

        const data = response.data;
        if (data.success) {
          console.log('🔗 [handlePayment] Redirecting to:', data.data.checkoutUrl);
          // Redirect to Chapa checkout
          window.location.href = data.data.checkoutUrl;
        } else {
          console.error('❌ [handlePayment] Payment initialization failed:', data.message);
          alert(data.message || 'Failed to initialize payment');
        }
      } else {
        console.log('📝 [handlePayment] Using manual payment method:', method);
        // Manual payment processing
        const response = await api.post(`/payment-reminders/${reminderId}/pay`, {
          paymentMethod: method === 'online' ? 'bank_transfer' : method,
          amount: parseFloat(amount),
          transactionId: `TXN-${Date.now()}`,
          notes: method === 'online' ? 'Online payment via customer portal' : 'Payment via customer portal'
        });

        const data = response.data;
        if (data.success) {
          alert('Payment processed successfully!');
          fetchReminders();
          setShowPaymentModal(false);
          setSelectedReminder(null);
        } else {
          alert(data.message || 'Payment failed');
        }
      }
    } catch (error) {
      console.error('❌ [handlePayment] Error processing payment:', error);
      console.error('📋 [handlePayment] Error details:', {
        message: error.message,
        response: error.response?.data,
        status: error.response?.status
      });
      
      let errorMessage = 'Payment failed. Please try again.';
      
      if (error.response?.data?.message) {
        errorMessage = error.response.data.message;
      } else if (error.response?.data?.error_msg) {
        errorMessage = error.response.data.error_msg;
      } else if (error.message.includes('Network Error')) {
        errorMessage = 'Network error. Please check your internet connection and try again.';
      } else if (error.response?.status === 400) {
        errorMessage = error.response.data?.message || 'Payment validation failed. Please check your information and try again.';
      } else if (error.response?.status === 404) {
        errorMessage = 'Contract not found. Please refresh the page and try again.';
      } else if (error.response?.status === 500) {
        errorMessage = 'Payment gateway is temporarily unavailable. Please try again later or contact support.';
      }
      
      alert(errorMessage);
    }
  };

  const isOverdue = (dueDate) => {
    return new Date(dueDate) < new Date();
  };

  const getDaysUntilDue = (dueDate) => {
    const today = new Date();
    const due = new Date(dueDate);
    const diffTime = due - today;
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return diffDays;
  };

  const getReminderPriority = (reminder) => {
    const daysUntilDue = getDaysUntilDue(reminder.dueDate);
    if (daysUntilDue < 0) return 'overdue';
    if (daysUntilDue <= 3) return 'urgent';
    if (daysUntilDue <= 7) return 'warning';
    return 'normal';
  };

  const getPriorityColor = (priority) => {
    switch (priority) {
      case 'overdue': return 'bg-red-50 border-red-500 text-red-800';
      case 'urgent': return 'bg-orange-50 border-orange-500 text-orange-800';
      case 'warning': return 'bg-yellow-50 border-yellow-500 text-yellow-800';
      default: return 'bg-blue-50 border-blue-500 text-blue-800';
    }
  };

  const getPriorityIcon = (priority) => {
    switch (priority) {
      case 'overdue': return <AlertTriangle className="w-5 h-5 text-red-600" />;
      case 'urgent': return <Clock className="w-5 h-5 text-orange-600" />;
      case 'warning': return <Calendar className="w-5 h-5 text-yellow-600" />;
      default: return <FileText className="w-5 h-5 text-blue-600" />;
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          {/* Header */}
          <div className="mb-8">
            <div className="flex items-center space-x-4 mb-4">
              <button
                onClick={() => navigate('/customer/dashboard')}
                className="flex items-center space-x-2 text-gray-600 hover:text-gray-900 transition-colors"
              >
                <ArrowLeft className="w-5 h-5" />
                <span>Back to Dashboard</span>
              </button>
            </div>
            <div className="flex items-center space-x-3">
              <Bell className="w-8 h-8 text-blue-600" />
              <div>
                <h1 className="text-3xl font-bold text-gray-900">Payment Reminders</h1>
                <p className="text-gray-600">Manage your insurance payment reminders and make payments</p>
              </div>
            </div>
          </div>

          {/* Loading State */}
          <div className="flex items-center justify-center h-64">
            <div className="text-center">
              <div className="animate-spin rounded-full h-12 w-12 border-4 border-blue-600 border-t-transparent mx-auto mb-4"></div>
              <p className="text-gray-600">Loading payment reminders...</p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center space-x-4 mb-4">
            <button
              onClick={() => navigate('/customer/dashboard')}
              className="flex items-center space-x-2 text-gray-600 hover:text-gray-900 transition-colors"
            >
              <ArrowLeft className="w-5 h-5" />
              <span>Back to Dashboard</span>
            </button>
          </div>
          <div className="flex items-center space-x-3">
            <Bell className="w-8 h-8 text-blue-600" />
            <div>
              <h1 className="text-3xl font-bold text-gray-900">Payment Reminders</h1>
              <p className="text-gray-600">Manage your insurance payment reminders and make payments</p>
            </div>
          </div>
        </div>

        {reminders.length === 0 ? (
          <div className="bg-white rounded-lg shadow-md p-8 text-center">
            <CheckCircle className="w-16 h-16 text-green-500 mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-gray-900 mb-2">All Payments Up to Date</h3>
            <p className="text-gray-600 mb-6">You have no outstanding payment reminders at this time.</p>
            
            <div className="mt-6 p-4 bg-gray-50 rounded-lg">
              <h4 className="text-sm font-medium text-gray-700 mb-2">Login Instructions</h4>
              <div className="text-xs text-gray-600 space-y-1">
                <p><strong>To see payment reminders, please login as:</strong></p>
                <p>Email: customer@test.com</p>
                <p>Password: password123</p>
                <p className="text-red-600 mt-2">Current user: {localStorage.getItem('userInfo') ? JSON.parse(localStorage.getItem('userInfo')).email : 'Not logged in'}</p>
              </div>
              <div className="mt-3 flex space-x-2">
                <button
                  onClick={() => {
                    localStorage.clear();
                    navigate('/login');
                  }}
                  className="px-3 py-1 bg-red-600 text-white text-xs rounded hover:bg-red-700"
                >
                  Logout & Login as Test Customer
                </button>
                <button
                  onClick={() => {
                    console.log('🔄 Manual refresh triggered');
                    handleRefresh();
                  }}
                  className="px-3 py-1 bg-blue-600 text-white text-xs rounded hover:bg-blue-700"
                >
                  Refresh Data
                </button>
              </div>
            </div>

            {/* Quick Actions */}
            <div className="mt-6 flex flex-col sm:flex-row gap-4 justify-center">
              <button
                onClick={() => navigate('/customer/dashboard')}
                className="flex items-center justify-center space-x-2 px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Back to Dashboard</span>
              </button>
              <button
                onClick={() => navigate('/customer/contracts')}
                className="flex items-center justify-center space-x-2 px-6 py-3 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
              >
                <FileText className="w-4 h-4" />
                <span>View Contracts</span>
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-6">
            {/* Summary Banner */}
            <div className="bg-gradient-to-r from-blue-600 to-blue-700 rounded-lg p-6 text-white">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-2xl font-bold mb-2">Outstanding Payment Reminders</h2>
                  <p className="text-blue-100">
                    You have {reminders.filter(r => r.status !== 'paid').length} outstanding payment reminder(s)
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-sm text-blue-100">Total Outstanding</p>
                  <p className="text-3xl font-bold">
                    {reminders
                      .filter(r => r.status !== 'paid')
                      .reduce((sum, r) => sum + (r.paymentAmount - (r.paidAmount || 0)), 0)
                      .toLocaleString()} ETB
                  </p>
                </div>
              </div>
            </div>

            {/* Payment Reminders List */}
            <div className="space-y-4">
              {reminders.map((reminder) => {
                const priority = getReminderPriority(reminder);
                const daysUntilDue = getDaysUntilDue(reminder.dueDate);
                const remainingAmount = reminder.paymentAmount - (reminder.paidAmount || 0);

                return (
                  <div
                    key={reminder._id}
                    className={`border-l-4 rounded-lg shadow-md p-6 ${getPriorityColor(priority)}`}
                    onClick={() => markReminderViewed(reminder._id)}
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex items-start space-x-4 flex-1">
                        {getPriorityIcon(priority)}
                        <div className="flex-1">
                          <div className="flex items-center space-x-2 mb-2">
                            <h3 className="text-lg font-semibold text-gray-900">
                              Payment Reminder #{reminder.reminderNumber}
                            </h3>
                            <span className={`px-2 py-1 text-xs font-semibold rounded-full ${
                              reminder.status === 'paid' 
                                ? 'bg-green-100 text-green-800'
                                : reminder.status === 'partially_paid'
                                ? 'bg-yellow-100 text-yellow-800'
                                : priority === 'overdue'
                                ? 'bg-red-100 text-red-800'
                                : 'bg-gray-100 text-gray-800'
                            }`}>
                              {reminder.status === 'paid' ? 'Paid' :
                               reminder.status === 'partially_paid' ? 'Partially Paid' :
                               priority === 'overdue' ? 'Overdue' : 'Pending'}
                            </span>
                          </div>

                          {/* Contract Details */}
                          <div className="bg-white bg-opacity-50 rounded-lg p-4 mb-4">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                              <div>
                                <p className="text-sm font-medium text-gray-700">Contract Details</p>
                                <p className="text-sm text-gray-900">
                                  {reminder.contractId?.contractNumber || `Contract-${reminder.contractId?._id?.slice(-6)}`}
                                </p>
                                <p className="text-sm text-gray-600">
                                  {reminder.contractId?.vehicleDetails?.make} {reminder.contractId?.vehicleDetails?.model}
                                </p>
                                <p className="text-sm text-gray-600">
                                  Plate: {reminder.contractId?.vehicleDetails?.plateNumber}
                                </p>
                              </div>
                              <div>
                                <p className="text-sm font-medium text-gray-700">Staff Contact</p>
                                <div className="flex items-center space-x-2 text-sm text-gray-900">
                                  <User className="w-4 h-4" />
                                  <span>{reminder.staffId?.fullName}</span>
                                </div>
                                <div className="flex items-center space-x-2 text-sm text-gray-600">
                                  <Mail className="w-4 h-4" />
                                  <span>{reminder.staffId?.email}</span>
                                </div>
                                <div className="flex items-center space-x-2 text-sm text-gray-600">
                                  <Phone className="w-4 h-4" />
                                  <span>{reminder.staffId?.phone || 'N/A'}</span>
                                </div>
                              </div>
                            </div>
                          </div>

                          {/* Payment Details */}
                          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
                            <div className="bg-white bg-opacity-50 rounded-lg p-3">
                              <div className="flex items-center space-x-2">
                                <DollarSign className="w-5 h-5 text-gray-600" />
                                <div>
                                  <p className="text-sm font-medium text-gray-700">Amount Due</p>
                                  <p className="text-lg font-bold text-gray-900">
                                    {remainingAmount.toLocaleString()} ETB
                                  </p>
                                </div>
                              </div>
                            </div>
                            <div className="bg-white bg-opacity-50 rounded-lg p-3">
                              <div className="flex items-center space-x-2">
                                <Calendar className="w-5 h-5 text-gray-600" />
                                <div>
                                  <p className="text-sm font-medium text-gray-700">Due Date</p>
                                  <p className="text-lg font-bold text-gray-900">
                                    {new Date(reminder.dueDate).toLocaleDateString()}
                                  </p>
                                  <p className={`text-sm ${
                                    daysUntilDue < 0 ? 'text-red-600' : 
                                    daysUntilDue <= 3 ? 'text-orange-600' : 'text-gray-600'
                                  }`}>
                                    {daysUntilDue < 0 
                                      ? `${Math.abs(daysUntilDue)} days overdue`
                                      : daysUntilDue === 0 
                                      ? 'Due today'
                                      : `${daysUntilDue} days remaining`
                                    }
                                  </p>
                                </div>
                              </div>
                            </div>
                            <div className="bg-white bg-opacity-50 rounded-lg p-3">
                              <div className="flex items-center space-x-2">
                                <CheckCircle className="w-5 h-5 text-gray-600" />
                                <div>
                                  <p className="text-sm font-medium text-gray-700">Paid Amount</p>
                                  <p className="text-lg font-bold text-gray-900">
                                    {(reminder.paidAmount || 0).toLocaleString()} ETB
                                  </p>
                                </div>
                              </div>
                            </div>
                          </div>

                          {/* Staff Message */}
                          {reminder.notes && (
                            <div className="bg-white bg-opacity-50 rounded-lg p-3 mb-4">
                              <p className="text-sm font-medium text-gray-700 mb-1">Message from Staff</p>
                              <p className="text-sm text-gray-900">{reminder.notes}</p>
                            </div>
                          )}

                          {/* Payment Methods removed per request */}
                        </div>
                      </div>

                      {/* Action Buttons */}
                      {reminder.status !== 'paid' && (
                        <div className="flex flex-col space-y-3 ml-4">
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedReminder(reminder);
                              setPaymentAmount(remainingAmount.toString());
                              setShowPaymentModal(true);
                            }}
                            className="flex items-center justify-center space-x-2 px-6 py-3 bg-gradient-to-r from-green-600 to-green-700 text-white rounded-lg hover:from-green-700 hover:to-green-800 transition-all duration-200 shadow-lg hover:shadow-xl transform hover:scale-105 font-semibold"
                          >
                            <CreditCard className="w-5 h-5" />
                            <span>PAY NOW</span>
                          </button>
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              window.open(`/customer/payment-receipt/${reminder._id}`, '_blank');
                            }}
                            className="flex items-center justify-center space-x-2 px-4 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700 transition-colors"
                          >
                            <Download className="w-4 h-4" />
                            <span>Receipt</span>
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Payment Modal */}
        {showPaymentModal && selectedReminder && (
          <PaymentModal
            reminder={selectedReminder}
            paymentAmount={paymentAmount}
            setPaymentAmount={setPaymentAmount}
            paymentMethod={paymentMethod}
            setPaymentMethod={setPaymentMethod}
            onClose={() => {
              setShowPaymentModal(false);
              setSelectedReminder(null);
            }}
            onSubmit={handlePayment}
          />
        )}
      </div>
    </div>
  );
};

const PaymentModal = ({ 
  reminder, 
  paymentAmount, 
  setPaymentAmount, 
  paymentMethod, 
  setPaymentMethod, 
  onClose, 
  onSubmit 
}) => {
  const remainingAmount = reminder.paymentAmount - (reminder.paidAmount || 0);
  const minAmount = reminder.minimumPaymentAmount || 0;
  const isTestMode = window.location.hostname === 'localhost' || 
                     window.location.hostname === '127.0.0.1';

  const handleSubmit = (e) => {
    e.preventDefault();

    onSubmit(reminder._id, remainingAmount, paymentMethod);
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg p-6 w-full max-w-md mx-4 max-h-[90vh] overflow-y-auto">
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-lg font-semibold">Process Payment</h3>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600">
            <X className="w-6 h-6" />
          </button>
        </div>

        {/* Test Mode Banner */}
        {isTestMode && (
          <div className="mb-4 bg-yellow-50 border-l-4 border-yellow-400 p-4 rounded">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <svg className="w-5 h-5 text-yellow-700" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                </svg>
              </div>
              <div className="ml-3">
                <p className="text-sm font-medium text-yellow-800">
                  Test Mode Active
                </p>
                <p className="text-xs text-yellow-700 mt-1">
                  Payments will be simulated. No real money will be charged.
                </p>
              </div>
            </div>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="bg-gray-50 p-4 rounded-lg">
            <h4 className="font-medium text-gray-900 mb-2">Payment Details</h4>
            <p className="text-sm text-gray-600">
              Reminder: #{reminder.reminderNumber}
            </p>
            <p className="text-sm text-gray-600">
              Required Payment Amount: {remainingAmount.toLocaleString()} ETB
            </p>
            {isTestMode && (
              <p className="text-xs text-yellow-600 mt-2">
                ⚠️ This is a test payment - no real transaction will occur
              </p>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Payment Amount (ETB)
            </label>
            <div className="relative">
              <input
                type="text"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-gray-100 cursor-not-allowed font-semibold"
                value={`${remainingAmount.toLocaleString()} ETB`}
                readOnly
                disabled
              />
              <div className="absolute right-3 top-2">
                <svg className="w-5 h-5 text-gray-500" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M5 9V7a5 5 0 0110 0v2a2 2 0 012 2v5a2 2 0 01-2 2H5a2 2 0 01-2-2v-5a2 2 0 012-2zm8-2v2H7V7a3 3 0 016 0z" clipRule="evenodd" />
                </svg>
              </div>
            </div>
            
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Payment Method
            </label>
            <select
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              value={paymentMethod}
              onChange={(e) => setPaymentMethod(e.target.value)}
              required
            >
              <option value="">Select payment method</option>
              <option value="chapa">
                {isTestMode ? 'Chapa Payment Gateway (Test Mode)' : 'Chapa Payment Gateway (Recommended)'}
              </option>
              <option value="online">Online Payment</option>
              <option value="bank_transfer">Bank Transfer</option>
              <option value="mobile_money">Mobile Money</option>
              <option value="cash">Cash</option>
            </select>
            
            {(paymentMethod === 'chapa' || paymentMethod === 'online') && (
              <div className="mt-2 p-3 bg-blue-50 border border-blue-200 rounded-lg">
                <div className="flex items-center space-x-2">
                  <CheckCircle className="w-5 h-5 text-blue-600" />
                  <span className="text-sm text-blue-800 font-medium">
                    {isTestMode ? 'Test Payment (Simulated)' : 'Secure Online Payment'}
                  </span>
                </div>
                <p className="text-xs text-blue-600 mt-1">
                  {isTestMode 
                    ? 'This will simulate a payment without charging real money.'
                    : 'You will be redirected to Chapa\'s secure payment gateway to complete your transaction.'
                  }
                </p>
              </div>
            )}
            
            {paymentMethod === 'bank_transfer' && (
              <div className="mt-2 p-3 bg-gray-50 border border-gray-200 rounded-lg">
                <p className="text-sm text-gray-700 font-medium mb-2">Bank Transfer Details:</p>
                <div className="text-xs text-gray-600 space-y-1">
                  <p><strong>Bank:</strong> Commercial Bank of Ethiopia</p>
                  <p><strong>Account:</strong> 1000123456789</p>
                  <p><strong>Account Name:</strong> VIMS Insurance</p>
                  <p className="text-orange-600 mt-2">Please include your reminder number in the transfer reference.</p>
                </div>
              </div>
            )}
            
            {paymentMethod === 'mobile_money' && (
              <div className="mt-2 p-3 bg-gray-50 border border-gray-200 rounded-lg">
                <p className="text-sm text-gray-700 font-medium mb-2">Mobile Money Options:</p>
                <div className="text-xs text-gray-600 space-y-1">
                  <p><strong>M-Birr:</strong> *847*1234#</p>
                  <p><strong>Telebirr:</strong> *127*1234#</p>
                  <p className="text-orange-600 mt-2">Please use your reminder number as reference.</p>
                </div>
              </div>
            )}
          </div>

          <div className="flex space-x-3 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
            >
              {isTestMode ? 'Simulate Payment' : 'Process Payment'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default PaymentReminders;
