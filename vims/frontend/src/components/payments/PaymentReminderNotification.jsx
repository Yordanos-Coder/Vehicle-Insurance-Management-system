import React, { useState, useEffect } from 'react';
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
  User
} from 'lucide-react';

const PaymentReminderNotification = () => {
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
      console.log('🔑 Token exists:', !!token);
      console.log('🔑 Token preview:', token ? token.substring(0, 20) + '...' : 'No token');
      console.log('👤 User info:', userInfo ? JSON.parse(userInfo) : 'No user info');
      console.log('📡 Testing payment reminders endpoint...');
      const response = await fetch('/api/payment-reminders/customer', {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });
      
      console.log('📡 Response status:', response.status);
      console.log('📡 Response headers:', Object.fromEntries(response.headers.entries()));
      
      if (!response.ok) {
        console.error('❌ Response not OK:', response.status, response.statusText);
        const errorText = await response.text();
        console.error('❌ Error response body:', errorText);
        setReminders([]);
        return;
      }
      
      const data = await response.json();
      console.log('📋 Full API response:', JSON.stringify(data, null, 2));
      
      if (data.success) {
        console.log('✅ Payment reminders loaded:', data.data?.length || 0);
        console.log('📋 Reminder details:', data.data?.map(r => ({
          id: r._id,
          number: r.reminderNumber,
          amount: r.paymentAmount,
          status: r.status,
          dueDate: r.dueDate
        })));
        setReminders(data.data || []);
      } else {
        console.error('❌ API returned error:', data.message);
        setReminders([]);
      }
      console.log('📡 Testing dashboard endpoint...');
      const dashboardResponse = await fetch('/api/customers/dashboard', {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });
      
      if (dashboardResponse.ok) {
        const dashboardData = await dashboardResponse.json();
        console.log('📊 Dashboard payment reminders:', dashboardData.data?.paymentReminders?.length || 0);
        console.log('📊 Dashboard reminder details:', dashboardData.data?.paymentReminders?.map(r => ({
          id: r._id,
          number: r.reminderNumber,
          amount: r.paymentAmount,
          status: r.status
        })));
      } else {
        console.error('❌ Dashboard endpoint failed:', dashboardResponse.status);
      }
      
    } catch (error) {
      console.error('❌ Error fetching reminders:', error);
      console.error('❌ Error stack:', error.stack);
      setReminders([]);
    } finally {
      setLoading(false);
    }
  };

  const markReminderViewed = async (reminderId) => {
    try {
      await fetch(`/api/payment-reminders/${reminderId}`, {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        }
      });
    } catch (error) {
      console.error('Error marking reminder as viewed:', error);
    }
  };

  const handlePayment = async (reminderId, amount, method) => {
    try {
      if (method === 'chapa' || method === 'online') {

        const response = await fetch(`/api/payment-reminders/${reminderId}/chapa/initialize`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${localStorage.getItem('token')}`
          },
          body: JSON.stringify({
            amount: parseFloat(amount),
            customerData: {
              deviceInfo: navigator.userAgent
            }
          })
        });

        const data = await response.json();
        if (data.success) {

          window.location.href = data.data.checkoutUrl;
        } else {
          alert(data.message || 'Failed to initialize payment');
        }
      } else {

        const response = await fetch(`/api/payment-reminders/${reminderId}/pay`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${localStorage.getItem('token')}`
          },
          body: JSON.stringify({
            paymentMethod: method,
            amount: parseFloat(amount),
            transactionId: `TXN-${Date.now()}`,
            notes: 'Payment via customer portal'
          })
        });

        const data = await response.json();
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
      console.error('Error processing payment:', error);
      alert('Payment failed');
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
      case 'overdue': return 'bg-red-100 border-red-500 text-red-800';
      case 'urgent': return 'bg-orange-100 border-orange-500 text-orange-800';
      case 'warning': return 'bg-yellow-100 border-yellow-500 text-yellow-800';
      default: return 'bg-blue-100 border-blue-500 text-blue-800';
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
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (reminders.length === 0) {
    return (
      <div className="bg-white rounded-lg shadow-md p-8 text-center">
        <CheckCircle className="w-16 h-16 text-green-500 mx-auto mb-4" />
        <h3 className="text-lg font-semibold text-gray-900 mb-2">All Payments Up to Date</h3>
        <p className="text-gray-600">You have no outstanding payment reminders at this time.</p>
        
        {/* Debug Section */}
        <div className="mt-6 p-4 bg-gray-50 rounded-lg">
          <h4 className="text-sm font-medium text-gray-700 mb-2">Debug Information</h4>
          <div className="text-xs text-gray-600 space-y-1">
            <p>Token exists: {!!localStorage.getItem('token') ? 'Yes' : 'No'}</p>
            <p>User info: {localStorage.getItem('userInfo') ? 'Yes' : 'No'}</p>
            <p>Current user: {localStorage.getItem('userInfo') ? JSON.parse(localStorage.getItem('userInfo')).email : 'Not logged in'}</p>
          </div>
          <button
            onClick={() => {
              console.log('🔄 Manual refresh triggered');
              setLoading(true);
              fetchReminders();
            }}
            className="mt-2 px-3 py-1 bg-blue-600 text-white text-xs rounded hover:bg-blue-700"
          >
            Refresh Data
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Summary Banner */}
      <div className="bg-gradient-to-r from-blue-600 to-blue-700 rounded-lg p-6 text-white">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold mb-2">Payment Reminders</h2>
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
                <div className="flex items-start space-x-4">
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

                    {/* Payment Methods */}
                    <div className="bg-white bg-opacity-50 rounded-lg p-3 mb-4">
                      <p className="text-sm font-medium text-gray-700 mb-2">Payment Methods</p>
                      <div className="space-y-2">
                        {reminder.paymentMethods?.map((method, index) => (
                          <div key={index} className="text-sm">
                            <span className="font-medium text-gray-900">
                              {method.method.replace('_', ' ').toUpperCase()}:
                            </span>
                            <span className="text-gray-600 ml-2">{method.details}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Action Buttons */}
                {reminder.status !== 'paid' && (
                  <div className="flex flex-col space-y-2">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedReminder(reminder);
                        setPaymentAmount(remainingAmount.toString());
                        setShowPaymentModal(true);
                      }}
                      className="flex items-center space-x-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
                    >
                      <CreditCard className="w-4 h-4" />
                      <span>Pay Now</span>
                    </button>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        window.open(`/customer/payment-receipt/${reminder._id}`, '_blank');
                      }}
                      className="flex items-center space-x-2 px-4 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700 transition-colors"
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

  const handleSubmit = (e) => {
    e.preventDefault();
    if (parseFloat(paymentAmount) < minAmount) {
      alert(`Minimum payment amount is ${minAmount.toLocaleString()} ETB`);
      return;
    }
    if (parseFloat(paymentAmount) > remainingAmount) {
      alert(`Payment amount cannot exceed remaining balance of ${remainingAmount.toLocaleString()} ETB`);
      return;
    }
    onSubmit(reminder._id, paymentAmount, paymentMethod);
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg p-6 w-full max-w-md mx-4">
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-lg font-semibold">Process Payment</h3>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600">
            <X className="w-6 h-6" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="bg-gray-50 p-4 rounded-lg">
            <h4 className="font-medium text-gray-900 mb-2">Payment Details</h4>
            <p className="text-sm text-gray-600">
              Reminder: #{reminder.reminderNumber}
            </p>
            <p className="text-sm text-gray-600">
              Remaining Balance: {remainingAmount.toLocaleString()} ETB
            </p>
            {minAmount > 0 && (
              <p className="text-sm text-gray-600">
                Minimum Payment: {minAmount.toLocaleString()} ETB
              </p>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Payment Amount (ETB)
            </label>
            <input
              type="number"
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              value={paymentAmount}
              onChange={(e) => setPaymentAmount(e.target.value)}
              min={minAmount}
              max={remainingAmount}
              step="0.01"
              required
            />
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
              <option value="chapa">Chapa Payment Gateway (Recommended)</option>
              <option value="online">Online Payment</option>
              <option value="bank_transfer">Bank Transfer</option>
              <option value="mobile_money">Mobile Money</option>
              <option value="cash">Cash</option>
            </select>
            
            {(paymentMethod === 'chapa' || paymentMethod === 'online') && (
              <div className="mt-2 p-3 bg-blue-50 border border-blue-200 rounded-lg">
                <div className="flex items-center space-x-2">
                  <svg className="w-5 h-5 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  <span className="text-sm text-blue-800 font-medium">Secure Online Payment</span>
                </div>
                <p className="text-xs text-blue-600 mt-1">
                  You will be redirected to Chapa's secure payment gateway to complete your transaction.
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
              Process Payment
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default PaymentReminderNotification;
