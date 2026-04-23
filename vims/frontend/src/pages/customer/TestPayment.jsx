import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { CheckCircle, AlertCircle, CreditCard, ArrowLeft } from 'lucide-react';
import api from '../../api';

const TestPayment = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [processing, setProcessing] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState('');

  const paymentId = searchParams.get('paymentId');
  const amount = searchParams.get('amount');
  const contractNumber = searchParams.get('contract');

  useEffect(() => {
    // Auto-process after 2 seconds to simulate payment gateway
    const timer = setTimeout(() => {
      handleTestPayment();
    }, 2000);

    return () => clearTimeout(timer);
  }, []);

  const handleTestPayment = async () => {
    setProcessing(true);
    try {
      // Simulate payment processing
      await new Promise(resolve => setTimeout(resolve, 1500));
      
      // Mark payment as successful
      setSuccess(true);
      setProcessing(false);
      
      // Redirect to success page after 2 seconds with payment ID and test flag
      setTimeout(() => {
        navigate(`/customer/payment-success/${paymentId}?test=true&amount=${amount}&contract=${contractNumber}`);
      }, 2000);
    } catch (err) {
      setError('Test payment failed');
      setProcessing(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center p-4">
      <div className="max-w-md w-full">
        {/* Test Mode Banner */}
        <div className="bg-yellow-100 border-l-4 border-yellow-500 p-4 mb-6 rounded-r-lg">
          <div className="flex items-center">
            <AlertCircle className="w-5 h-5 text-yellow-700 mr-2" />
            <div>
              <p className="font-semibold text-yellow-800">Test Mode</p>
              <p className="text-sm text-yellow-700">Chapa payment gateway not configured</p>
            </div>
          </div>
        </div>

        {/* Payment Card */}
        <div className="bg-white rounded-2xl shadow-2xl p-8">
          <div className="text-center mb-8">
            <div className="inline-flex items-center justify-center w-16 h-16 bg-blue-100 rounded-full mb-4">
              <CreditCard className="w-8 h-8 text-blue-600" />
            </div>
            <h1 className="text-2xl font-bold text-gray-900 mb-2">Test Payment</h1>
            <p className="text-gray-600">Simulating payment processing</p>
          </div>

          {/* Payment Details */}
          <div className="bg-gray-50 rounded-lg p-6 mb-6">
            <div className="space-y-3">
              <div className="flex justify-between">
                <span className="text-gray-600">Contract:</span>
                <span className="font-semibold text-gray-900">{contractNumber}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Amount:</span>
                <span className="font-semibold text-gray-900">{parseFloat(amount).toLocaleString()} ETB</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Payment ID:</span>
                <span className="font-mono text-sm text-gray-700">{paymentId?.slice(-8)}</span>
              </div>
            </div>
          </div>

          {/* Status */}
          {processing && (
            <div className="text-center py-6">
              <div className="inline-block animate-spin rounded-full h-12 w-12 border-4 border-blue-600 border-t-transparent mb-4"></div>
              <p className="text-gray-700 font-medium">Processing payment...</p>
              <p className="text-sm text-gray-500 mt-2">Please wait</p>
            </div>
          )}

          {success && (
            <div className="text-center py-6">
              <div className="inline-flex items-center justify-center w-16 h-16 bg-green-100 rounded-full mb-4">
                <CheckCircle className="w-10 h-10 text-green-600" />
              </div>
              <p className="text-green-700 font-semibold text-lg">Payment Successful!</p>
              <p className="text-sm text-gray-600 mt-2">Redirecting...</p>
            </div>
          )}

          {error && (
            <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-4">
              <p className="text-red-800">{error}</p>
            </div>
          )}

          {/* Info Box */}
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mt-6">
            <p className="text-sm text-blue-800">
              <strong>Note:</strong> This is a test payment simulation. In production, you would be redirected to the Chapa payment gateway.
            </p>
          </div>

          {/* Actions */}
          <div className="mt-6 flex space-x-3">
            <button
              onClick={() => navigate('/customer/dashboard')}
              className="flex-1 flex items-center justify-center space-x-2 px-4 py-3 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Back to Dashboard</span>
            </button>
          </div>
        </div>

        {/* Setup Instructions */}
        <div className="mt-6 bg-white rounded-lg shadow p-6">
          <h3 className="font-semibold text-gray-900 mb-3">To Enable Real Payments:</h3>
          <ol className="text-sm text-gray-700 space-y-2 list-decimal list-inside">
            <li>Add CHAPA_SECRET_KEY to backend .env file</li>
            <li>Restart the backend server</li>
            <li>Payments will then use real Chapa gateway</li>
          </ol>
        </div>
      </div>
    </div>
  );
};

export default TestPayment;
