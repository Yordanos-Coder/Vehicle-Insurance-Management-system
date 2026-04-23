import { useState, useEffect } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { 
  CheckCircle, 
  Download, 
  Printer, 
  Mail, 
  ArrowLeft, 
  FileText,
  CreditCard,
  Calendar,
  User,
  DollarSign,
  Shield,
  ExternalLink,
  RefreshCw
} from 'lucide-react';
import api from '../../api';

const PaymentSuccess = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { paymentId } = useParams();
  
  const [paymentData, setPaymentData] = useState(null);
  const [receipt, setReceipt] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [generatingReceipt, setGeneratingReceipt] = useState(false);
  const [emailSending, setEmailSending] = useState(false);

  useEffect(() => {
    handlePaymentSuccess();
  }, []);

  const handlePaymentSuccess = async () => {
    try {
      console.log('🎉 Processing payment success...');
      
      // Get payment data from URL params or location state
      const urlParams = new URLSearchParams(location.search);
      const isTestPayment = urlParams.get('test') === 'true';
      const transactionId = urlParams.get('tx_ref') || urlParams.get('transaction_id');
      const status = urlParams.get('status');
      const amount = urlParams.get('amount');
      const contractNumber = urlParams.get('contract');
      const gatewayRef = urlParams.get('trx_ref');
      
      console.log('📊 Payment success params:', { isTestPayment, paymentId, amount, contractNumber });
      
      if (isTestPayment) {
        // Handle test payment - create mock payment data
        console.log('🧪 Processing test payment success');
        
        const mockPaymentData = {
          _id: paymentId,
          transactionId: `TEST-${paymentId?.slice(-8) || Date.now()}`,
          amount: parseFloat(amount) || 5000,
          currency: 'ETB',
          status: 'completed',
          paymentMethod: 'chapa_test',
          paidAt: new Date().toISOString(),
          createdAt: new Date().toISOString(),
          description: `Test payment for contract ${contractNumber}`,
          customerId: {
            fullName: 'Test Customer',
            email: 'customer@test.com'
          },
          contractId: {
            contractNumber: contractNumber || 'TEST-CONTRACT',
            vehicleDetails: {
              make: 'Test Vehicle',
              model: 'Test Model',
              plateNumber: 'TEST-123'
            }
          },
          metadata: {
            testMode: true,
            note: 'This is a test payment simulation'
          }
        };
        
        setPaymentData(mockPaymentData);
        
        // Create mock receipt data
        const mockReceipt = {
          _id: `receipt-${Date.now()}`,
          receiptNumber: `RCP-TEST-${Date.now().toString().slice(-6)}`,
          paymentId: paymentId,
          amount: mockPaymentData.amount,
          currency: mockPaymentData.currency,
          generatedAt: new Date().toISOString(),
          testMode: true
        };
        
        setReceipt(mockReceipt);
        console.log('✅ Test payment data created successfully');
        setLoading(false);
        return;
      }
      
      const gatewayData = {
        transactionId: gatewayRef || transactionId,
        status: status,
        amount: amount,
        timestamp: new Date().toISOString(),
        source: 'payment_gateway_redirect'
      };
      
      console.log('📊 Gateway data:', gatewayData);
      
      // If we have paymentId from params, use it; otherwise try to find payment
      let currentPaymentId = paymentId;
      
      if (!currentPaymentId && transactionId) {
        // Try to find payment by transaction ID
        const searchResponse = await api.get(`/payments?transactionId=${transactionId}`);
        if (searchResponse.data.success && searchResponse.data.data.payments.length > 0) {
          currentPaymentId = searchResponse.data.data.payments[0]._id;
        }
      }
      
      if (!currentPaymentId) {
        throw new Error('Payment ID not found. Please contact support.');
      }
      
      // Fetch payment details
      const paymentResponse = await api.get(`/payments/${currentPaymentId}`);
      if (!paymentResponse.data.success) {
        throw new Error('Failed to fetch payment details');
      }
      
      setPaymentData(paymentResponse.data.data);
      
      // Generate receipt automatically
      await generateReceipt(currentPaymentId, gatewayData);
      
    } catch (error) {
      console.error('❌ Payment success processing failed:', error);
      setError(error.message || 'Failed to process payment success');
    } finally {
      setLoading(false);
    }
  };

  const generateReceipt = async (paymentId, gatewayData = {}) => {
    try {
      setGeneratingReceipt(true);
      console.log('🧾 Generating receipt for payment:', paymentId);
      
      // Check if this is a test payment
      const urlParams = new URLSearchParams(location.search);
      const isTestPayment = urlParams.get('test') === 'true';
      
      if (isTestPayment) {
        // For test payments, we already created mock receipt data
        console.log('✅ Test receipt already generated');
        return;
      }
      
      const response = await api.post(`/receipts/generate/${paymentId}`, gatewayData);
      
      if (response.data.success) {
        setReceipt(response.data.data);
        console.log('✅ Receipt generated successfully:', response.data.data.receiptNumber);
      } else {
        throw new Error(response.data.message || 'Failed to generate receipt');
      }
      
    } catch (error) {
      console.error('❌ Receipt generation failed:', error);
      // Don't show error to user if receipt generation fails - they can still access it later
      console.log('ℹ️ Receipt will be available in dashboard');
    } finally {
      setGeneratingReceipt(false);
    }
  };

  const handleViewReceipt = () => {
    const urlParams = new URLSearchParams(location.search);
    const isTestPayment = urlParams.get('test') === 'true';
    
    if (isTestPayment) {
      // For test payments, redirect to test receipt page
      const amount = urlParams.get('amount');
      const contractNumber = urlParams.get('contract');
      navigate(`/customer/receipt/test?paymentId=${paymentId}&amount=${amount}&contract=${contractNumber}`);
      return;
    }
    
    if (receipt) {
      window.open(`/customer/receipt/${receipt._id}`, '_blank');
    } else if (paymentData) {
      window.open(`/customer/payment-receipt/${paymentData._id}`, '_blank');
    }
  };

  const handleDownloadReceipt = async () => {
    try {
      const urlParams = new URLSearchParams(location.search);
      const isTestPayment = urlParams.get('test') === 'true';
      
      if (isTestPayment) {
        // For test payments, create a mock download
        alert('Test Download\n\nThis is a test payment.\nIn production, this would download a real PDF receipt.');
        return;
      }
      
      if (!receipt) return;
      
      const response = await api.get(`/receipts/${receipt._id}/download`, {
        responseType: 'blob'
      });
      
      const blob = new Blob([response.data], { type: 'application/pdf' });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `receipt-${receipt.receiptNumber}.pdf`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
      
    } catch (error) {
      console.error('❌ Download failed:', error);
      alert('Failed to download receipt. Please try again.');
    }
  };

  const handlePrintReceipt = () => {
    const urlParams = new URLSearchParams(location.search);
    const isTestPayment = urlParams.get('test') === 'true';
    
    if (isTestPayment) {
      // For test payments, open test receipt in new window for printing
      const amount = urlParams.get('amount');
      const contractNumber = urlParams.get('contract');
      window.open(`/customer/receipt/test?paymentId=${paymentId}&amount=${amount}&contract=${contractNumber}`, '_blank');
      return;
    }
    
    if (receipt) {
      window.open(`/receipts/${receipt._id}/print`, '_blank');
    }
  };

  const handleEmailReceipt = async () => {
    try {
      const urlParams = new URLSearchParams(location.search);
      const isTestPayment = urlParams.get('test') === 'true';
      
      if (isTestPayment) {
        alert('Test Email\n\nThis is a test payment.\nIn production, this would email the receipt to your registered email address.');
        return;
      }
      
      if (!receipt) return;
      
      setEmailSending(true);
      const response = await api.post(`/receipts/${receipt._id}/email`);
      
      if (response.data.success) {
        alert('Receipt sent to your email successfully!');
      } else {
        throw new Error(response.data.message);
      }
      
    } catch (error) {
      console.error('❌ Email failed:', error);
      alert('Failed to send receipt via email. Please try again.');
    } finally {
      setEmailSending(false);
    }
  };

  const handleBackToDashboard = () => {
    navigate('/customer/dashboard?payment=success');
  };

  const handleViewAllReceipts = () => {
    navigate('/customer/receipts');
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-green-50 to-blue-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-16 w-16 border-4 border-green-600 border-t-transparent mx-auto mb-4"></div>
          <p className="text-gray-600 text-lg">Processing your payment...</p>
          <p className="text-gray-500 text-sm mt-2">Please wait while we generate your receipt</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-red-50 to-orange-50 flex items-center justify-center">
        <div className="max-w-md w-full mx-4">
          <div className="bg-white rounded-lg shadow-lg p-8 text-center">
            <div className="text-red-500 mb-4">
              <FileText className="w-16 h-16 mx-auto" />
            </div>
            <h2 className="text-2xl font-bold text-gray-900 mb-4">Processing Error</h2>
            <p className="text-gray-600 mb-6">{error}</p>
            <div className="space-y-3">
              <button
                onClick={handleBackToDashboard}
                className="w-full flex items-center justify-center space-x-2 px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
              >
                <ArrowLeft className="w-5 h-5" />
                <span>Back to Dashboard</span>
              </button>
              <button
                onClick={() => window.location.reload()}
                className="w-full flex items-center justify-center space-x-2 px-6 py-3 bg-gray-600 text-white rounded-lg hover:bg-gray-700 transition-colors"
              >
                <RefreshCw className="w-5 h-5" />
                <span>Retry</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-green-50 via-blue-50 to-purple-50 py-8">
      <div className="max-w-4xl mx-auto px-4">
        {/* Test Mode Banner */}
        {new URLSearchParams(location.search).get('test') === 'true' && (
          <div className="bg-yellow-100 border-l-4 border-yellow-500 p-4 mb-6 rounded-r-lg">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <svg className="w-5 h-5 text-yellow-700" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                </svg>
              </div>
              <div className="ml-3">
                <p className="text-sm font-medium text-yellow-800">
                  Test Mode - This is a simulated payment
                </p>
                <p className="text-xs text-yellow-700 mt-1">
                  No real money was charged. This is for testing purposes only.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Success Header */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-20 h-20 bg-green-100 rounded-full mb-4">
            <CheckCircle className="w-12 h-12 text-green-600" />
          </div>
          <h1 className="text-4xl font-bold text-gray-900 mb-2">Payment Successful!</h1>
          <p className="text-xl text-gray-600">
            {new URLSearchParams(location.search).get('test') === 'true' 
              ? 'Your test payment has been processed successfully' 
              : 'Your payment has been processed successfully'
            }
          </p>
        </div>

        {/* Payment Details Card */}
        {paymentData && (
          <div className="bg-white rounded-lg shadow-lg p-8 mb-8">
            <h2 className="text-2xl font-bold text-gray-900 mb-6 flex items-center">
              <CreditCard className="w-6 h-6 mr-3 text-blue-600" />
              Payment Details
            </h2>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-4">
                <div className="flex items-center space-x-3">
                  <FileText className="w-5 h-5 text-gray-400" />
                  <div>
                    <p className="text-sm text-gray-600">Transaction ID</p>
                    <p className="font-mono text-sm bg-gray-100 px-2 py-1 rounded">
                      {paymentData.transactionId}
                    </p>
                  </div>
                </div>
                
                <div className="flex items-center space-x-3">
                  <Calendar className="w-5 h-5 text-gray-400" />
                  <div>
                    <p className="text-sm text-gray-600">Payment Date</p>
                    <p className="font-medium">
                      {new Date(paymentData.paidAt || paymentData.createdAt).toLocaleString()}
                    </p>
                  </div>
                </div>
                
                <div className="flex items-center space-x-3">
                  <CreditCard className="w-5 h-5 text-gray-400" />
                  <div>
                    <p className="text-sm text-gray-600">Payment Method</p>
                    <p className="font-medium capitalize">
                      {paymentData.paymentMethod === 'chapa' ? 'Chapa Payment Gateway' : 
                       paymentData.paymentMethod === 'chapa_test' ? 'Test Payment (Chapa Simulation)' :
                       paymentData.paymentMethod}
                    </p>
                    {paymentData.metadata?.testMode && (
                      <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-yellow-100 text-yellow-800 mt-1">
                        Test Mode
                      </span>
                    )}
                  </div>
                </div>
              </div>
              
              <div className="space-y-4">
                <div className="flex items-center space-x-3">
                  <DollarSign className="w-5 h-5 text-gray-400" />
                  <div>
                    <p className="text-sm text-gray-600">Amount Paid</p>
                    <p className="text-2xl font-bold text-green-600">
                      {paymentData.amount?.toLocaleString()} {paymentData.currency || 'ETB'}
                    </p>
                  </div>
                </div>
                
                <div className="flex items-center space-x-3">
                  <Shield className="w-5 h-5 text-gray-400" />
                  <div>
                    <p className="text-sm text-gray-600">Status</p>
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
                      {paymentData.status}
                    </span>
                  </div>
                </div>
                
                {paymentData.customerId && (
                  <div className="flex items-center space-x-3">
                    <User className="w-5 h-5 text-gray-400" />
                    <div>
                      <p className="text-sm text-gray-600">Customer</p>
                      <p className="font-medium">
                        {paymentData.customerId.fullName || paymentData.customerId.name}
                      </p>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Receipt Section */}
        <div className="bg-white rounded-lg shadow-lg p-8 mb-8">
          <h2 className="text-2xl font-bold text-gray-900 mb-6 flex items-center">
            <FileText className="w-6 h-6 mr-3 text-blue-600" />
            Payment Receipt
          </h2>
          
          {generatingReceipt ? (
            <div className="text-center py-8">
              <div className="animate-spin rounded-full h-12 w-12 border-4 border-blue-600 border-t-transparent mx-auto mb-4"></div>
              <p className="text-gray-600">Generating your receipt...</p>
            </div>
          ) : receipt ? (
            <div className="space-y-6">
              <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                <div className="flex items-center">
                  <CheckCircle className="w-5 h-5 text-green-600 mr-2" />
                  <span className="text-green-800 font-medium">
                    Receipt generated successfully! Receipt #: {receipt.receiptNumber}
                  </span>
                </div>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                <button
                  onClick={handleViewReceipt}
                  className="flex items-center justify-center space-x-2 px-4 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                >
                  <ExternalLink className="w-5 h-5" />
                  <span>View Receipt</span>
                </button>
                
                <button
                  onClick={handleDownloadReceipt}
                  className="flex items-center justify-center space-x-2 px-4 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
                >
                  <Download className="w-5 h-5" />
                  <span>Download PDF</span>
                </button>
                
                <button
                  onClick={handlePrintReceipt}
                  className="flex items-center justify-center space-x-2 px-4 py-3 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors"
                >
                  <Printer className="w-5 h-5" />
                  <span>Print Receipt</span>
                </button>
                
                <button
                  onClick={handleEmailReceipt}
                  disabled={emailSending}
                  className="flex items-center justify-center space-x-2 px-4 py-3 bg-orange-600 text-white rounded-lg hover:bg-orange-700 transition-colors disabled:opacity-50"
                >
                  <Mail className="w-5 h-5" />
                  <span>{emailSending ? 'Sending...' : 'Email Receipt'}</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="text-center py-8">
              <FileText className="w-16 h-16 text-gray-400 mx-auto mb-4" />
              <p className="text-gray-600 mb-4">Receipt will be available shortly</p>
              <p className="text-sm text-gray-500">You can access your receipt from the dashboard</p>
            </div>
          )}
        </div>

        {/* Action Buttons */}
        <div className="flex flex-col sm:flex-row gap-4 justify-center">
          <button
            onClick={handleBackToDashboard}
            className="flex items-center justify-center space-x-2 px-8 py-4 bg-gray-600 text-white rounded-lg hover:bg-gray-700 transition-colors"
          >
            <ArrowLeft className="w-5 h-5" />
            <span>Back to Dashboard</span>
          </button>
          
          <button
            onClick={handleViewAllReceipts}
            className="flex items-center justify-center space-x-2 px-8 py-4 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
          >
            <FileText className="w-5 h-5" />
            <span>View All Receipts</span>
          </button>
        </div>

        {/* Additional Information */}
        <div className="mt-8 bg-blue-50 border border-blue-200 rounded-lg p-6">
          <h3 className="text-lg font-semibold text-blue-900 mb-3">What's Next?</h3>
          <ul className="space-y-2 text-blue-800">
            <li className="flex items-center space-x-2">
              <CheckCircle className="w-4 h-4" />
              <span>Your payment has been confirmed and processed</span>
            </li>
            <li className="flex items-center space-x-2">
              <CheckCircle className="w-4 h-4" />
              <span>Receipt is available for download, printing, and email</span>
            </li>
            <li className="flex items-center space-x-2">
              <CheckCircle className="w-4 h-4" />
              <span>You can access all your receipts from your dashboard</span>
            </li>
            <li className="flex items-center space-x-2">
              <CheckCircle className="w-4 h-4" />
              <span>A confirmation email will be sent to your registered email</span>
            </li>
          </ul>
        </div>
      </div>
    </div>
  );
};

export default PaymentSuccess;
