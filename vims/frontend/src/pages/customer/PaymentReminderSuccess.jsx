import React, { useState, useEffect } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { CheckCircle, XCircle, Clock, ArrowLeft, Download, Home } from 'lucide-react';

const PaymentReminderSuccess = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [paymentStatus, setPaymentStatus] = useState('verifying');
  const [paymentData, setPaymentData] = useState(null);
  const [error, setError] = useState(null);

  const txRef = searchParams.get('tx_ref');
  const status = searchParams.get('status');

  useEffect(() => {
    if (txRef) {
      verifyPayment(txRef);
    } else {
      setError('No transaction reference found');
      setPaymentStatus('failed');
    }
  }, [txRef]);

  const verifyPayment = async (transactionRef) => {
    try {
      const response = await fetch(`/api/payment-reminders/chapa/verify/${transactionRef}`, {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        }
      });

      const data = await response.json();
      
      if (data.success) {
        setPaymentStatus('success');
        setPaymentData(data.data);
      } else {
        setPaymentStatus('failed');
        setError(data.message || 'Payment verification failed');
      }
    } catch (error) {
      console.error('Error verifying payment:', error);
      setPaymentStatus('failed');
      setError('Failed to verify payment. Please contact support.');
    }
  };

  const handleDownloadReceipt = () => {

    const receiptData = {
      transactionId: paymentData?.payment?.transactionId,
      amount: paymentData?.payment?.amount,
      date: new Date().toLocaleDateString(),
      contractNumber: paymentData?.payment?.contractId?.contractNumber,
      customerName: paymentData?.payment?.customerId?.fullName
    };

    const receiptContent = `
VIMS Insurance Payment Receipt
==============================

Transaction ID: ${receiptData.transactionId}
Contract Number: ${receiptData.contractNumber}
Customer: ${receiptData.customerName}
Amount: ${receiptData.amount} ETB
Date: ${receiptData.date}
Status: Completed

Thank you for your payment!
    `;

    const blob = new Blob([receiptContent], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `VIMS-Receipt-${receiptData.transactionId}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  if (paymentStatus === 'verifying') {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="bg-white rounded-lg shadow-lg p-8 max-w-md w-full mx-4">
          <div className="text-center">
            <Clock className="w-16 h-16 text-blue-600 mx-auto mb-4 animate-spin" />
            <h2 className="text-2xl font-bold text-gray-900 mb-2">Verifying Payment</h2>
            <p className="text-gray-600">Please wait while we verify your payment...</p>
            <div className="mt-4">
              <div className="animate-pulse flex space-x-1 justify-center">
                <div className="w-2 h-2 bg-blue-600 rounded-full"></div>
                <div className="w-2 h-2 bg-blue-600 rounded-full"></div>
                <div className="w-2 h-2 bg-blue-600 rounded-full"></div>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (paymentStatus === 'success') {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="bg-white rounded-lg shadow-lg p-8 max-w-2xl w-full mx-4">
          <div className="text-center">
            <CheckCircle className="w-20 h-20 text-green-600 mx-auto mb-6" />
            <h1 className="text-3xl font-bold text-gray-900 mb-2">Payment Successful!</h1>
            <p className="text-lg text-gray-600 mb-8">Your insurance payment has been processed successfully.</p>
            
            {paymentData?.payment && (
              <div className="bg-green-50 border border-green-200 rounded-lg p-6 mb-8 text-left">
                <h3 className="text-lg font-semibold text-green-800 mb-4">Payment Details</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                  <div>
                    <p className="text-gray-600">Transaction ID</p>
                    <p className="font-medium text-gray-900">{paymentData.payment.transactionId}</p>
                  </div>
                  <div>
                    <p className="text-gray-600">Amount Paid</p>
                    <p className="font-medium text-green-600 text-lg">
                      {paymentData.payment.amount?.toLocaleString()} ETB
                    </p>
                  </div>
                  <div>
                    <p className="text-gray-600">Contract Number</p>
                    <p className="font-medium text-gray-900">
                      {paymentData.payment.contractId?.contractNumber || 'N/A'}
                    </p>
                  </div>
                  <div>
                    <p className="text-gray-600">Payment Date</p>
                    <p className="font-medium text-gray-900">
                      {new Date(paymentData.payment.paidAt || Date.now()).toLocaleDateString()}
                    </p>
                  </div>
                </div>
              </div>
            )}

            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-8">
              <h4 className="font-semibold text-blue-800 mb-2">What happens next?</h4>
              <ul className="text-sm text-blue-700 text-left space-y-1">
                <li>• Your contract status has been updated</li>
                <li>• You will receive a confirmation email shortly</li>
                <li>• Policy documents will be processed within 2-3 business days</li>
                <li>• You can track your contract status in your dashboard</li>
              </ul>
            </div>

            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <button
                onClick={handleDownloadReceipt}
                className="flex items-center justify-center gap-2 px-6 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
              >
                <Download className="w-5 h-5" />
                Download Receipt
              </button>
              <button
                onClick={() => navigate('/customer/payment-reminders')}
                className="flex items-center justify-center gap-2 px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
              >
                <ArrowLeft className="w-5 h-5" />
                Back to Reminders
              </button>
              <button
                onClick={() => navigate('/customer/dashboard')}
                className="flex items-center justify-center gap-2 px-6 py-3 bg-gray-600 text-white rounded-lg hover:bg-gray-700 transition-colors"
              >
                <Home className="w-5 h-5" />
                Dashboard
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }
  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center">
      <div className="bg-white rounded-lg shadow-lg p-8 max-w-md w-full mx-4">
        <div className="text-center">
          <XCircle className="w-20 h-20 text-red-600 mx-auto mb-6" />
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Payment Failed</h1>
          <p className="text-lg text-gray-600 mb-6">We were unable to process your payment.</p>
          
          {error && (
            <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-6">
              <p className="text-sm text-red-700">{error}</p>
            </div>
          )}

          <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 mb-8">
            <h4 className="font-semibold text-yellow-800 mb-2">What you can do:</h4>
            <ul className="text-sm text-yellow-700 text-left space-y-1">
              <li>• Check your payment method and try again</li>
              <li>• Ensure you have sufficient funds</li>
              <li>• Contact your bank if the issue persists</li>
              <li>• Reach out to our support team for assistance</li>
            </ul>
          </div>

          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <button
              onClick={() => navigate('/customer/payment-reminders')}
              className="flex items-center justify-center gap-2 px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
            >
              <ArrowLeft className="w-5 h-5" />
              Try Again
            </button>
            <button
              onClick={() => navigate('/customer/dashboard')}
              className="flex items-center justify-center gap-2 px-6 py-3 bg-gray-600 text-white rounded-lg hover:bg-gray-700 transition-colors"
            >
              <Home className="w-5 h-5" />
              Dashboard
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default PaymentReminderSuccess;
