import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  FaMoneyBillWave,
  FaShieldAlt,
  FaClock,
  FaCheckCircle,
  FaExclamationTriangle,
  FaFileContract,
  FaCar,
  FaCalendarAlt,
  FaSpinner,
  FaLock,
  FaCreditCard,
  FaMobile,
  FaUniversity,
  FaArrowLeft,
  FaInfoCircle
} from 'react-icons/fa';
import axios from 'axios';
import { API_BASE } from '../../api/auth';

const SecurePayment = () => {
  const { paymentTransactionId } = useParams();
  const navigate = useNavigate();
  
  const [paymentTransaction, setPaymentTransaction] = useState(null);
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState('');
  const [timeRemaining, setTimeRemaining] = useState('');

  useEffect(() => {
    if (paymentTransactionId) {
      fetchPaymentTransaction();
    }
  }, [paymentTransactionId]);

  useEffect(() => {
    if (paymentTransaction?.paymentDeadline) {
      const timer = setInterval(() => {
        updateTimeRemaining();
      }, 1000);

      return () => clearInterval(timer);
    }
  }, [paymentTransaction]);

  const fetchPaymentTransaction = async () => {
    try {
      setLoading(true);
      const token = JSON.parse(localStorage.getItem('user'))?.token;
      
      const response = await axios.get(
        `${API_BASE}/api/payment-workflow/transactions/${paymentTransactionId}`,
        {
          headers: { Authorization: `Bearer ${token}` }
        }
      );

      if (response.data.success) {
        setPaymentTransaction(response.data.data);
      }
    } catch (error) {
      console.error('Error fetching payment transaction:', error);
      setError('Failed to load payment details');
    } finally {
      setLoading(false);
    }
  };

  const updateTimeRemaining = () => {
    if (!paymentTransaction?.paymentDeadline) return;

    const deadline = new Date(paymentTransaction.paymentDeadline);
    const now = new Date();
    const timeDiff = deadline - now;

    if (timeDiff <= 0) {
      setTimeRemaining('Expired');
      return;
    }

    const days = Math.floor(timeDiff / (1000 * 60 * 60 * 24));
    const hours = Math.floor((timeDiff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
    const minutes = Math.floor((timeDiff % (1000 * 60 * 60)) / (1000 * 60));

    if (days > 0) {
      setTimeRemaining(`${days}d ${hours}h ${minutes}m`);
    } else if (hours > 0) {
      setTimeRemaining(`${hours}h ${minutes}m`);
    } else {
      setTimeRemaining(`${minutes}m`);
    }
  };

  const handlePayNow = async () => {
    try {
      setProcessing(true);
      setError('');
      
      const token = JSON.parse(localStorage.getItem('user'))?.token;
      
      const response = await axios.post(
        `${API_BASE}/api/payment-workflow/transactions/${paymentTransactionId}/initiate`,
        {},
        {
          headers: { Authorization: `Bearer ${token}` }
        }
      );

      if (response.data.success) {

        window.location.href = response.data.data.checkoutUrl;
      }
    } catch (error) {
      console.error('Error initiating payment:', error);
      setError(error.response?.data?.message || 'Failed to initiate payment');
      setProcessing(false);
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'pending': return 'text-yellow-600 bg-yellow-100';
      case 'processing': return 'text-blue-600 bg-blue-100';
      case 'completed': return 'text-green-600 bg-green-100';
      case 'failed': return 'text-red-600 bg-red-100';
      case 'cancelled': return 'text-gray-600 bg-gray-100';
      default: return 'text-gray-600 bg-gray-100';
    }
  };

  const isExpired = paymentTransaction?.paymentDeadline && new Date(paymentTransaction.paymentDeadline) < new Date();
  const canPay = paymentTransaction?.status === 'pending' && !isExpired;

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <FaSpinner className="animate-spin text-4xl text-blue-600 mx-auto mb-4" />
          <p className="text-gray-600">Loading payment details...</p>
        </div>
      </div>
    );
  }

  if (error && !paymentTransaction) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center max-w-md mx-auto p-6">
          <FaExclamationTriangle className="text-4xl text-red-600 mx-auto mb-4" />
          <h2 className="text-xl font-bold text-gray-900 mb-2">Payment Not Found</h2>
          <p className="text-gray-600 mb-4">{error}</p>
          <button
            onClick={() => navigate('/customer/dashboard')}
            className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
          >
            Back to Dashboard
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-4xl mx-auto px-4">
        
        {/* Header */}
        <div className="mb-8">
          <button
            onClick={() => navigate('/customer/dashboard')}
            className="flex items-center space-x-2 text-gray-600 hover:text-gray-900 mb-4"
          >
            <FaArrowLeft />
            <span>Back to Dashboard</span>
          </button>
          
          <div className="flex items-center space-x-3">
            <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center">
              <FaMoneyBillWave className="text-blue-600 text-xl" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Secure Payment</h1>
              <p className="text-gray-600">Complete your insurance contract payment</p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          
          {/* Payment Details */}
          <div className="lg:col-span-2 space-y-6">
            
            {/* Payment Summary */}
            <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm">
              <h2 className="text-xl font-bold text-gray-900 mb-6">Payment Summary</h2>
              
              <div className="space-y-4">
                <div className="flex items-center justify-between py-3 border-b border-gray-100">
                  <span className="text-gray-600">Contract Number</span>
                  <span className="font-semibold">{paymentTransaction?.contractId?.contractNumber}</span>
                </div>
                
                <div className="flex items-center justify-between py-3 border-b border-gray-100">
                  <span className="text-gray-600">Policy Type</span>
                  <span className="font-semibold">{paymentTransaction?.contractId?.policyType}</span>
                </div>
                
                <div className="flex items-center justify-between py-3 border-b border-gray-100">
                  <span className="text-gray-600">Vehicle</span>
                  <span className="font-semibold">
                    {paymentTransaction?.contractId?.vehicleDetails?.make} {paymentTransaction?.contractId?.vehicleDetails?.model}
                  </span>
                </div>
                
                <div className="flex items-center justify-between py-3 border-b border-gray-100">
                  <span className="text-gray-600">Plate Number</span>
                  <span className="font-semibold">{paymentTransaction?.contractId?.vehicleDetails?.plateNumber}</span>
                </div>
                
                <div className="flex items-center justify-between py-4 bg-blue-50 rounded-lg px-4">
                  <span className="text-lg font-semibold text-gray-900">Total Amount</span>
                  <span className="text-2xl font-bold text-blue-600">
                    {paymentTransaction?.amount?.toLocaleString()} {paymentTransaction?.currency}
                  </span>
                </div>
              </div>
            </div>

            {/* Payment Status */}
            <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Payment Status</h3>
              
              <div className="flex items-center justify-between mb-4">
                <span className="text-gray-600">Current Status</span>
                <span className={`px-3 py-1 rounded-full text-sm font-medium ${getStatusColor(paymentTransaction?.status)}`}>
                  {paymentTransaction?.status ? paymentTransaction.status.charAt(0).toUpperCase() + paymentTransaction.status.slice(1) : 'Unknown'}
                </span>
              </div>
              
              <div className="flex items-center justify-between mb-4">
                <span className="text-gray-600">Payment Deadline</span>
                <div className="text-right">
                  <p className="font-semibold">
                    {new Date(paymentTransaction?.paymentDeadline).toLocaleDateString()}
                  </p>
                  {timeRemaining && (
                    <p className={`text-sm ${isExpired ? 'text-red-600' : 'text-orange-600'}`}>
                      {isExpired ? 'Expired' : `${timeRemaining} remaining`}
                    </p>
                  )}
                </div>
              </div>
              
              <div className="flex items-center justify-between">
                <span className="text-gray-600">Reference Number</span>
                <span className="font-mono text-sm bg-gray-100 px-2 py-1 rounded">
                  {paymentTransaction?.transactionReference}
                </span>
              </div>
            </div>

            {/* Error Display */}
            {error && (
              <div className="bg-red-50 border border-red-200 rounded-lg p-4 flex items-center space-x-3">
                <FaExclamationTriangle className="text-red-600" />
                <p className="text-red-800">{error}</p>
              </div>
            )}

            {/* Expired Notice */}
            {isExpired && (
              <div className="bg-red-50 border border-red-200 rounded-lg p-6">
                <div className="flex items-center space-x-3 mb-3">
                  <FaClock className="text-red-600 text-xl" />
                  <h3 className="text-lg font-semibold text-red-900">Payment Expired</h3>
                </div>
                <p className="text-red-800 mb-4">
                  The payment deadline for this contract has passed. Please contact our support team to reactivate your payment.
                </p>
                <button
                  onClick={() => navigate('/customer/support')}
                  className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors"
                >
                  Contact Support
                </button>
              </div>
            )}
          </div>

          {/* Payment Action */}
          <div className="space-y-6">
            
            {/* Security Notice */}
            <div className="bg-green-50 border border-green-200 rounded-2xl p-6">
              <div className="flex items-center space-x-3 mb-4">
                <FaShieldAlt className="text-green-600 text-xl" />
                <h3 className="text-lg font-semibold text-green-900">Secure Payment</h3>
              </div>
              <div className="space-y-3 text-sm text-green-800">
                <div className="flex items-center space-x-2">
                  <FaLock className="text-green-600" />
                  <span>256-bit SSL encryption</span>
                </div>
                <div className="flex items-center space-x-2">
                  <FaCheckCircle className="text-green-600" />
                  <span>PCI DSS compliant</span>
                </div>
                <div className="flex items-center space-x-2">
                  <FaShieldAlt className="text-green-600" />
                  <span>Chapa secure gateway</span>
                </div>
              </div>
            </div>

            {/* Payment Methods */}
            <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Accepted Payment Methods</h3>
              <div className="space-y-3">
                <div className="flex items-center space-x-3 p-3 border border-gray-200 rounded-lg">
                  <FaMobile className="text-blue-600" />
                  <span className="text-sm font-medium">Telebirr</span>
                </div>
                <div className="flex items-center space-x-3 p-3 border border-gray-200 rounded-lg">
                  <FaUniversity className="text-green-600" />
                  <span className="text-sm font-medium">Bank Transfer</span>
                </div>
                <div className="flex items-center space-x-3 p-3 border border-gray-200 rounded-lg">
                  <FaCreditCard className="text-purple-600" />
                  <span className="text-sm font-medium">Credit/Debit Card</span>
                </div>
              </div>
            </div>

            {/* Pay Now Button */}
            {canPay && (
              <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm">
                <button
                  onClick={handlePayNow}
                  disabled={processing}
                  className="w-full py-4 bg-blue-600 text-white rounded-xl hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center justify-center space-x-3 text-lg font-semibold"
                >
                  {processing ? (
                    <>
                      <FaSpinner className="animate-spin" />
                      <span>Processing...</span>
                    </>
                  ) : (
                    <>
                      <FaLock />
                      <span>Pay Securely Now</span>
                    </>
                  )}
                </button>
                
                <div className="mt-4 p-3 bg-blue-50 rounded-lg">
                  <div className="flex items-start space-x-2">
                    <FaInfoCircle className="text-blue-600 mt-0.5" />
                    <div className="text-sm text-blue-800">
                      <p className="font-medium mb-1">What happens next?</p>
                      <ul className="space-y-1 text-xs">
                        <li>• You'll be redirected to Chapa's secure payment page</li>
                        <li>• Choose your preferred payment method</li>
                        <li>• Complete the payment process</li>
                        <li>• Receive instant confirmation</li>
                      </ul>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Already Paid */}
            {paymentTransaction?.status === 'completed' && (
              <div className="bg-green-50 border border-green-200 rounded-2xl p-6">
                <div className="text-center">
                  <FaCheckCircle className="text-4xl text-green-600 mx-auto mb-3" />
                  <h3 className="text-lg font-semibold text-green-900 mb-2">Payment Completed</h3>
                  <p className="text-green-800 text-sm mb-4">
                    Your payment has been successfully processed and your policy is now active.
                  </p>
                  <button
                    onClick={() => navigate('/customer/contracts')}
                    className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
                  >
                    View Contract
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default SecurePayment;
