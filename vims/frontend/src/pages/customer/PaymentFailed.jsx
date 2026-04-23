import { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { 
  XCircle, 
  AlertTriangle, 
  RefreshCw, 
  ArrowLeft, 
  CreditCard, 
  Phone, 
  Mail,
  HelpCircle,
  Clock,
  Shield
} from 'lucide-react';

const PaymentFailed = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const [failureReason, setFailureReason] = useState('');
  const [transactionId, setTransactionId] = useState('');
  const [amount, setAmount] = useState('');
  const [retryCount, setRetryCount] = useState(0);

  useEffect(() => {
    analyzeFailure();
  }, []);

  const analyzeFailure = () => {
    const urlParams = new URLSearchParams(location.search);
    const status = urlParams.get('status');
    const message = urlParams.get('message');
    const txRef = urlParams.get('tx_ref');
    const paymentAmount = urlParams.get('amount');
    
    setTransactionId(txRef || 'N/A');
    setAmount(paymentAmount || '0');
    
    // Determine failure reason based on status and message
    let reason = 'Payment processing failed';
    
    if (status === 'cancelled' || status === 'canceled') {
      reason = 'Payment was cancelled by user';
    } else if (status === 'failed') {
      if (message?.toLowerCase().includes('insufficient')) {
        reason = 'Insufficient funds in your account';
      } else if (message?.toLowerCase().includes('declined')) {
        reason = 'Payment was declined by your bank';
      } else if (message?.toLowerCase().includes('expired')) {
        reason = 'Payment session expired';
      } else if (message?.toLowerCase().includes('network')) {
        reason = 'Network connection error occurred';
      } else {
        reason = message || 'Payment processing failed';
      }
    } else if (status === 'timeout') {
      reason = 'Payment request timed out';
    }
    
    setFailureReason(reason);
    
    // Track retry count from localStorage
    const retries = parseInt(localStorage.getItem('payment_retry_count') || '0');
    setRetryCount(retries);
  };

  const handleRetryPayment = () => {
    const newRetryCount = retryCount + 1;
    localStorage.setItem('payment_retry_count', newRetryCount.toString());
    
    // Navigate back to payment page
    navigate('/customer/payment-center', {
      state: {
        retryAttempt: newRetryCount,
        previousFailure: failureReason
      }
    });
  };

  const handleBackToDashboard = () => {
    // Clear retry count when going back to dashboard
    localStorage.removeItem('payment_retry_count');
    navigate('/customer/dashboard');
  };

  const handleContactSupport = () => {
    navigate('/contact', {
      state: {
        subject: 'Payment Failed',
        details: {
          transactionId,
          failureReason,
          amount,
          timestamp: new Date().toISOString()
        }
      }
    });
  };

  const getFailureIcon = () => {
    if (failureReason.toLowerCase().includes('cancelled')) {
      return <Clock className="w-16 h-16 text-yellow-500" />;
    } else if (failureReason.toLowerCase().includes('declined') || failureReason.toLowerCase().includes('insufficient')) {
      return <XCircle className="w-16 h-16 text-red-500" />;
    } else {
      return <AlertTriangle className="w-16 h-16 text-orange-500" />;
    }
  };

  const getFailureColor = () => {
    if (failureReason.toLowerCase().includes('cancelled')) {
      return 'from-yellow-50 to-orange-50';
    } else if (failureReason.toLowerCase().includes('declined') || failureReason.toLowerCase().includes('insufficient')) {
      return 'from-red-50 to-pink-50';
    } else {
      return 'from-orange-50 to-red-50';
    }
  };

  const getSuggestions = () => {
    const suggestions = [];
    
    if (failureReason.toLowerCase().includes('insufficient')) {
      suggestions.push('Check your account balance and ensure sufficient funds');
      suggestions.push('Try using a different payment method');
    } else if (failureReason.toLowerCase().includes('declined')) {
      suggestions.push('Contact your bank to verify the transaction');
      suggestions.push('Check if your card is activated for online payments');
      suggestions.push('Verify your card details are correct');
    } else if (failureReason.toLowerCase().includes('expired')) {
      suggestions.push('Start a new payment session');
      suggestions.push('Complete the payment process more quickly');
    } else if (failureReason.toLowerCase().includes('network')) {
      suggestions.push('Check your internet connection');
      suggestions.push('Try again in a few minutes');
    } else if (failureReason.toLowerCase().includes('cancelled')) {
      suggestions.push('Complete the payment process without cancelling');
      suggestions.push('Ensure you have enough time to complete the payment');
    } else {
      suggestions.push('Try again with the same or different payment method');
      suggestions.push('Contact support if the problem persists');
    }
    
    return suggestions;
  };

  return (
    <div className={`min-h-screen bg-gradient-to-br ${getFailureColor()} py-8`}>
      <div className="max-w-4xl mx-auto px-4">
        {/* Failure Header */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-20 h-20 bg-white rounded-full mb-4 shadow-lg">
            {getFailureIcon()}
          </div>
          <h1 className="text-4xl font-bold text-gray-900 mb-2">Payment Failed</h1>
          <p className="text-xl text-gray-600">We couldn't process your payment</p>
        </div>

        {/* Failure Details Card */}
        <div className="bg-white rounded-lg shadow-lg p-8 mb-8">
          <h2 className="text-2xl font-bold text-gray-900 mb-6 flex items-center">
            <AlertTriangle className="w-6 h-6 mr-3 text-orange-600" />
            What Happened?
          </h2>
          
          <div className="bg-red-50 border border-red-200 rounded-lg p-6 mb-6">
            <div className="flex items-start space-x-3">
              <XCircle className="w-6 h-6 text-red-600 mt-0.5" />
              <div>
                <h3 className="text-lg font-semibold text-red-900 mb-2">Payment Failed</h3>
                <p className="text-red-800">{failureReason}</p>
              </div>
            </div>
          </div>

          {transactionId !== 'N/A' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
              <div className="flex items-center space-x-3">
                <CreditCard className="w-5 h-5 text-gray-400" />
                <div>
                  <p className="text-sm text-gray-600">Transaction Reference</p>
                  <p className="font-mono text-sm bg-gray-100 px-2 py-1 rounded">
                    {transactionId}
                  </p>
                </div>
              </div>
              
              {amount !== '0' && (
                <div className="flex items-center space-x-3">
                  <div className="w-5 h-5 text-gray-400">💰</div>
                  <div>
                    <p className="text-sm text-gray-600">Attempted Amount</p>
                    <p className="font-medium text-lg">
                      {parseFloat(amount).toLocaleString()} ETB
                    </p>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Suggestions */}
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-6">
            <h3 className="text-lg font-semibold text-blue-900 mb-3 flex items-center">
              <HelpCircle className="w-5 h-5 mr-2" />
              What You Can Do
            </h3>
            <ul className="space-y-2 text-blue-800">
              {getSuggestions().map((suggestion, index) => (
                <li key={index} className="flex items-start space-x-2">
                  <div className="w-2 h-2 bg-blue-600 rounded-full mt-2"></div>
                  <span>{suggestion}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="bg-white rounded-lg shadow-lg p-8 mb-8">
          <h2 className="text-2xl font-bold text-gray-900 mb-6">What's Next?</h2>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <button
              onClick={handleRetryPayment}
              className="flex items-center justify-center space-x-3 px-6 py-4 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
            >
              <RefreshCw className="w-6 h-6" />
              <div className="text-left">
                <div className="font-bold">Try Again</div>
                <div className="text-sm opacity-90">
                  {retryCount > 0 ? `Attempt ${retryCount + 1}` : 'Retry payment'}
                </div>
              </div>
            </button>
            
            <button
              onClick={handleContactSupport}
              className="flex items-center justify-center space-x-3 px-6 py-4 bg-orange-600 text-white rounded-lg hover:bg-orange-700 transition-colors"
            >
              <HelpCircle className="w-6 h-6" />
              <div className="text-left">
                <div className="font-bold">Get Help</div>
                <div className="text-sm opacity-90">Contact support</div>
              </div>
            </button>
          </div>
          
          <div className="mt-4">
            <button
              onClick={handleBackToDashboard}
              className="w-full flex items-center justify-center space-x-2 px-6 py-3 bg-gray-600 text-white rounded-lg hover:bg-gray-700 transition-colors"
            >
              <ArrowLeft className="w-5 h-5" />
              <span>Back to Dashboard</span>
            </button>
          </div>
        </div>

        {/* Support Information */}
        <div className="bg-white rounded-lg shadow-lg p-8">
          <h2 className="text-2xl font-bold text-gray-900 mb-6 flex items-center">
            <Shield className="w-6 h-6 mr-3 text-green-600" />
            Need Help?
          </h2>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="flex items-start space-x-4">
              <div className="bg-blue-100 rounded-full p-3">
                <Phone className="w-6 h-6 text-blue-600" />
              </div>
              <div>
                <h3 className="font-semibold text-gray-900 mb-1">Call Support</h3>
                <p className="text-gray-600 text-sm mb-2">Speak with our payment specialists</p>
                <p className="font-mono text-blue-600">+251 91 123 4567</p>
                <p className="text-xs text-gray-500">Available 24/7</p>
              </div>
            </div>
            
            <div className="flex items-start space-x-4">
              <div className="bg-green-100 rounded-full p-3">
                <Mail className="w-6 h-6 text-green-600" />
              </div>
              <div>
                <h3 className="font-semibold text-gray-900 mb-1">Email Support</h3>
                <p className="text-gray-600 text-sm mb-2">Send us your payment details</p>
                <p className="font-mono text-green-600">support@abayvims.com</p>
                <p className="text-xs text-gray-500">Response within 2 hours</p>
              </div>
            </div>
          </div>
          
          <div className="mt-6 bg-gray-50 rounded-lg p-4">
            <p className="text-sm text-gray-600">
              <strong>Important:</strong> No receipt will be generated for failed payments. 
              Your account has not been charged. If you see a pending charge, it will be 
              automatically reversed within 3-5 business days.
            </p>
          </div>
        </div>

        {/* Security Notice */}
        <div className="mt-8 bg-green-50 border border-green-200 rounded-lg p-6">
          <div className="flex items-center space-x-3">
            <Shield className="w-6 h-6 text-green-600" />
            <div>
              <h3 className="font-semibold text-green-900">Your Information is Safe</h3>
              <p className="text-green-800 text-sm mt-1">
                All payment information is encrypted and secure. No sensitive data is stored after a failed transaction.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default PaymentFailed;
