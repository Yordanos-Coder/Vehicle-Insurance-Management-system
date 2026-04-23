import React, { useState, useEffect } from 'react';
import { 
  AlertTriangle, 
  Clock, 
  DollarSign, 
  Calendar, 
  CreditCard, 
  CheckCircle, 
  X,
  Bell
} from 'lucide-react';
import api from '../../api';

const PaymentReminderNotifications = () => {
  const [reminders, setReminders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [selectedReminder, setSelectedReminder] = useState(null);

  useEffect(() => {
    fetchPaymentReminders();
  }, []);

  const fetchPaymentReminders = async () => {
    try {
      console.log('🔔 Fetching payment reminder notifications...');
      const token = localStorage.getItem('token');
      
      if (!token) {
        console.log('❌ No token found, user not logged in');
        setLoading(false);
        return;
      }

      const response = await fetch('/api/customers/dashboard', {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (!response.ok) {
        console.error('❌ Dashboard API failed:', response.status);
        setLoading(false);
        return;
      }

      const data = await response.json();
      console.log('📊 Dashboard data received:', data);

      if (data.success && data.data.paymentReminders) {
        const activeReminders = data.data.paymentReminders.filter(r => r.status !== 'paid');
        console.log('🔔 Active payment reminders:', activeReminders.length);
        setReminders(activeReminders);
      }
    } catch (error) {
      console.error('❌ Error fetching payment reminders:', error);
    } finally {
      setLoading(false);
    }
  };

  const handlePayNow = (reminder) => {
    console.log('💳 Pay Now clicked for reminder:', reminder.reminderNumber);
    setSelectedReminder(reminder);
    setShowModal(true);
  };

  const processPayment = async (paymentMethod) => {
    try {
      console.log('💳 Processing Chapa payment for:', selectedReminder.reminderNumber);
      const loadingMessage = 'Initializing secure Chapa payment...';
      const response = await api.post(`/payment-reminders/${selectedReminder._id}/chapa/initialize`, {
        amount: selectedReminder.remainingAmount || selectedReminder.paymentAmount,
        customerData: {
          deviceInfo: navigator.userAgent,
          timestamp: new Date().toISOString()
        }
      });

      const data = response.data;
      if (data.success) {
        console.log('✅ Chapa payment initialized, redirecting to checkout...');

        localStorage.setItem('pendingPayment', JSON.stringify({
          reminderId: selectedReminder._id,
          transactionId: data.data.transactionReference,
          amount: selectedReminder.remainingAmount || selectedReminder.paymentAmount,
          timestamp: new Date().toISOString()
        }));
        window.location.href = data.data.checkoutUrl;
      } else {
        console.error('❌ Chapa initialization failed:', data.message);
        alert(data.message || 'Failed to initialize payment. Please try again.');
      }
    } catch (error) {
      console.error('❌ Payment processing error:', error);
      let errorMessage = 'Payment processing failed. Please try again.';
      
      if (error.response) {

        const serverError = error.response.data;
        errorMessage = serverError.message || serverError.error || errorMessage;
        if (serverError.code === 'REMINDER_NOT_FOUND') {
          errorMessage = 'Payment reminder not found. Please refresh the page and try again.';
        } else if (serverError.code === 'CHAPA_INIT_FAILED') {
          errorMessage = 'Payment gateway is temporarily unavailable. Please try again later.';
        } else if (serverError.code === 'INSUFFICIENT_FUNDS') {
          errorMessage = 'Insufficient funds. Please check your account balance.';
        }
        
        console.error('Server error details:', serverError);
      } else if (error.request) {

        errorMessage = 'Network connection failed. Please check your internet connection and try again.';
      }
      
      alert(`Payment Error: ${errorMessage}`);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center p-4">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (reminders.length === 0) {
    return (
      <div className="bg-green-50 border border-green-200 rounded-lg p-4 text-center">
        <CheckCircle className="w-8 h-8 text-green-500 mx-auto mb-2" />
        <p className="text-green-800 font-medium">All payments up to date!</p>
        <p className="text-green-600 text-sm">You have no outstanding payment reminders.</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center space-x-2 mb-4">
        <Bell className="w-5 h-5 text-orange-600" />
        <h3 className="text-lg font-semibold text-gray-900">Payment Reminders</h3>
        <span className="bg-red-100 text-red-800 text-xs font-medium px-2 py-1 rounded-full">
          {reminders.length}
        </span>
      </div>

      {reminders.map((reminder) => {
        const isOverdue = new Date(reminder.dueDate) < new Date();
        const daysUntilDue = Math.ceil((new Date(reminder.dueDate) - new Date()) / (1000 * 60 * 60 * 24));
        const remainingAmount = reminder.remainingAmount || (reminder.paymentAmount - (reminder.paidAmount || 0));

        return (
          <div
            key={reminder._id}
            className={`border-l-4 rounded-lg shadow-sm p-4 ${
              isOverdue 
                ? 'bg-red-50 border-red-500' 
                : daysUntilDue <= 3 
                ? 'bg-orange-50 border-orange-500' 
                : 'bg-blue-50 border-blue-500'
            }`}
          >
            <div className="flex items-start justify-between">
              <div className="flex-1">
                <div className="flex items-center space-x-2 mb-2">
                  {isOverdue ? (
                    <AlertTriangle className="w-5 h-5 text-red-600" />
                  ) : daysUntilDue <= 3 ? (
                    <Clock className="w-5 h-5 text-orange-600" />
                  ) : (
                    <Calendar className="w-5 h-5 text-blue-600" />
                  )}
                  <h4 className="font-semibold text-gray-900">
                    Payment Reminder #{reminder.reminderNumber}
                  </h4>
                  <span className={`px-2 py-1 text-xs font-semibold rounded-full ${
                    isOverdue 
                      ? 'bg-red-100 text-red-800' 
                      : daysUntilDue <= 3 
                      ? 'bg-orange-100 text-orange-800' 
                      : 'bg-blue-100 text-blue-800'
                  }`}>
                    {isOverdue ? 'OVERDUE' : daysUntilDue <= 0 ? 'DUE TODAY' : `${daysUntilDue} days left`}
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-3">
                  <div>
                    <p className="text-sm text-gray-600">Contract</p>
                    <p className="font-medium text-gray-900">
                      {reminder.contractId?.contractNumber || `#${reminder.contractId?._id?.slice(-6)}`}
                    </p>
                    <p className="text-sm text-gray-600">
                      {reminder.contractId?.vehicleDetails?.make} {reminder.contractId?.vehicleDetails?.model}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600">Amount Due</p>
                    <p className="text-xl font-bold text-gray-900">
                      {remainingAmount.toLocaleString()} ETB
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600">Due Date</p>
                    <p className="font-medium text-gray-900">
                      {new Date(reminder.dueDate).toLocaleDateString()}
                    </p>
                  </div>
                </div>

                {reminder.notes && (
                  <div className="bg-white bg-opacity-50 rounded p-2 mb-3">
                    <p className="text-sm text-gray-700">{reminder.notes}</p>
                  </div>
                )}
              </div>

              <div className="ml-4">
                <button
                  onClick={() => handlePayNow(reminder)}
                  className={`flex items-center space-x-2 px-4 py-2 rounded-lg font-medium transition-colors ${
                    isOverdue
                      ? 'bg-red-600 hover:bg-red-700 text-white'
                      : 'bg-green-600 hover:bg-green-700 text-white'
                  }`}
                >
                  <CreditCard className="w-4 h-4" />
                  <span>Pay Now</span>
                </button>
              </div>
            </div>
          </div>
        );
      })}

      {/* Payment Modal */}
      {showModal && selectedReminder && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-md mx-4">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-semibold">Choose Payment Method</h3>
              <button 
                onClick={() => setShowModal(false)}
                className="text-gray-400 hover:text-gray-600"
              >
                <X className="w-6 h-6" />
              </button>
            </div>

            <div className="mb-4 p-4 bg-gray-50 rounded-lg">
              <h4 className="font-medium text-gray-900 mb-2">Payment Details</h4>
              <p className="text-sm text-gray-600">
                Reminder: #{selectedReminder.reminderNumber}
              </p>
              <p className="text-sm text-gray-600">
                Amount: {(selectedReminder.remainingAmount || selectedReminder.paymentAmount).toLocaleString()} ETB
              </p>
            </div>

            <div className="space-y-3">
              <button
                onClick={() => processPayment('chapa')}
                className="w-full flex items-center justify-center space-x-2 px-4 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
              >
                <CreditCard className="w-5 h-5" />
                <span>Pay with Chapa</span>
              </button>
              
              <div className="text-center text-sm text-gray-600 mt-3">
                <p>Secure payment powered by Chapa</p>
                <p className="text-xs">Supports all major payment methods in Ethiopia</p>
              </div>
            </div>

            <div className="mt-4 pt-4 border-t">
              <button
                onClick={() => setShowModal(false)}
                className="w-full px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default PaymentReminderNotifications;
