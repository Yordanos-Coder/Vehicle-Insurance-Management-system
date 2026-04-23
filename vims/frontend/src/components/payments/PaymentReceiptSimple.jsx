import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { CheckCircle, Download, ArrowLeft } from 'lucide-react';
import api from '../../api';

// Simple number-to-words helper for amounts (works for reasonably sized integers)
const amountToWords = (num) => {
  if (!num && num !== 0) return 'Zero';
  const a = ['','One','Two','Three','Four','Five','Six','Seven','Eight','Nine','Ten','Eleven','Twelve','Thirteen','Fourteen','Fifteen','Sixteen','Seventeen','Eighteen','Nineteen'];
  const b = ['','', 'Twenty','Thirty','Forty','Fifty','Sixty','Seventy','Eighty','Ninety'];

  const toWords = (n) => {
    if (n < 20) return a[n];
    if (n < 100) return b[Math.floor(n/10)] + (n%10 ? ' ' + a[n%10] : '');
    if (n < 1000) return a[Math.floor(n/100)] + ' Hundred' + (n%100 ? ' ' + toWords(n%100) : '');
    if (n < 1000000) return toWords(Math.floor(n/1000)) + ' Thousand' + (n%1000 ? ' ' + toWords(n%1000) : '');
    if (n < 1000000000) return toWords(Math.floor(n/1000000)) + ' Million' + (n%1000000 ? ' ' + toWords(n%1000000) : '');
    return n.toString();
  };

  const integerPart = Math.floor(num);
  const words = toWords(integerPart);
  return words ? words : 'Zero';
};

const PaymentReceiptSimple = () => {
  const { paymentId } = useParams();
  const navigate = useNavigate();
  const [payment, setPayment] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetchPaymentDetails();
  }, [paymentId]);

  const fetchPaymentDetails = async () => {
    try {
      console.log('🧾 Fetching payment receipt for:', paymentId);
      
      if (!paymentId) {
        setError('No payment ID provided');
        return;
      }

      const response = await api.get(`/payments/${paymentId}`);
      const data = response.data;

      console.log('📡 API Response:', data);

      if (data.success) {
        setPayment(data.data);
        console.log('✅ Payment details loaded:', data.data);
      } else {
        console.error('❌ API Error:', data.message);
        setError(data.message || 'Failed to load payment details');
      }
    } catch (error) {
      console.error('❌ Error fetching payment details:', error);
      console.error('❌ Error response:', error.response?.data);
      console.error('❌ Error status:', error.response?.status);
      
      if (error.response?.status === 401) {
        setError('Authentication required. Please log in again.');
      } else if (error.response?.status === 404) {
        setError('Payment receipt not found. The payment may not exist or you may not have access to it.');
      } else if (error.response?.status === 403) {
        setError('Access denied. You do not have permission to view this payment receipt.');
      } else {
        setError(`Failed to load payment receipt: ${error.response?.data?.message || error.message}`);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleDownloadReceipt = () => {
    window.print();
  };

  const handleBackToDashboard = () => {
    navigate('/customer/dashboard');
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-4 border-blue-600 border-t-transparent mx-auto mb-4"></div>
          <p className="text-gray-600">Loading payment receipt...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="max-w-md w-full mx-4">
          <div className="bg-white rounded-lg shadow-lg p-8 text-center">
            <h2 className="text-2xl font-bold text-gray-900 mb-4">Receipt Not Found</h2>
            <p className="text-gray-600 mb-6">{error}</p>
            <button
              onClick={handleBackToDashboard}
              className="flex items-center space-x-2 px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors mx-auto"
            >
              <ArrowLeft className="w-5 h-5" />
              <span>Back to Dashboard</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-4xl mx-auto px-4">
        {/* Header Actions */}
        <div className="flex justify-between items-center mb-6">
          <button
            onClick={handleBackToDashboard}
            className="flex items-center space-x-2 px-4 py-2 text-gray-600 hover:text-gray-800 transition-colors"
          >
            <ArrowLeft className="w-5 h-5" />
            <span>Back to Dashboard</span>
          </button>
          
          <button
            onClick={handleDownloadReceipt}
            className="flex items-center space-x-2 px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
          >
            <Download className="w-5 h-5" />
            <span>Download Receipt</span>
          </button>
        </div>

        {/* Receipt Content - stylized layout matching requested format */}
        <div className="bg-white rounded-lg shadow-lg overflow-hidden p-8 print:p-0">
          <div className="max-w-3xl mx-auto">
            <div className="text-center mb-6">
              <h1 className="text-4xl font-extrabold text-blue-900">PAYMENT RECEIPT</h1>
              <p className="text-lg text-blue-700 italic">For Vehicle Insurance</p>
            </div>

            {payment && (
              <div className="space-y-6 text-gray-800">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-3">
                    <div>
                      <p className="text-sm text-gray-600">Receipt No:</p>
                      <p className="font-medium text-lg">{payment.receiptNumber || payment._id?.slice(-12) || '---'}</p>
                    </div>

                    <div>
                      <p className="text-sm text-gray-600">Date:</p>
                      <p className="font-medium">{new Date(payment.paidAt || payment.createdAt).toLocaleDateString()}</p>
                    </div>

                    <div>
                      <p className="text-sm text-gray-600">Received From:</p>
                      <p className="font-medium">{payment.payerName || payment.user?.fullName || 'Customer'}</p>
                    </div>

                    {payment.payerAddress && (
                      <div>
                        <p className="text-sm text-gray-600">Address:</p>
                        <p className="font-medium">{payment.payerAddress}</p>
                      </div>
                    )}

                    <div>
                      <p className="text-sm text-gray-600">Policy Number:</p>
                      <p className="font-medium">{payment.policyNumber || payment.serviceReference || 'N/A'}</p>
                    </div>

                    <div>
                      <p className="text-sm text-gray-600">Vehicle:</p>
                      <p className="font-medium">{payment.vehicle || payment.serviceDescription || 'N/A'}</p>
                    </div>

                    <div>
                      <p className="text-sm text-gray-600">Payment Amount:</p>
                      <p className="font-medium text-xl">{payment.amount?.toLocaleString()} {payment.currency || 'ETB'}</p>
                    </div>

                    <div>
                      <p className="text-sm text-gray-600">Payment Method:</p>
                      <p className="font-medium">{(payment.paymentMethod || '').replace('_', ' ').toUpperCase() || 'N/A'}</p>
                    </div>
                  </div>

                  <div className="space-y-3">
                    <div>
                      <p className="text-sm text-gray-600">Towards:</p>
                      <p className="font-medium text-lg">Vehicle Insurance Premium</p>
                    </div>

                    <div>
                      <p className="text-sm text-gray-600">Coverage Period:</p>
                      <p className="font-medium">{payment.coverageStart ? `${new Date(payment.coverageStart).toLocaleDateString()} to ${new Date(payment.coverageEnd).toLocaleDateString()}` : 'N/A'}</p>
                    </div>

                    <div className="mt-8 bg-gray-50 p-4 rounded">
                      <p className="text-sm">This receipt serves as proof of payment for the insurance premium.</p>
                      <p className="text-xs text-gray-500 mt-1">Generated on {new Date().toLocaleString()}</p>
                    </div>
                  </div>
                </div>

                <div className="mt-6 text-center">
                  <p className="italic">Received the sum of</p>
                  <p className="text-lg font-semibold">{amountToWords(payment.amount || 0)} Only</p>
                  <p className="mt-2 text-sm text-gray-600">for the above policy.</p>
                </div>

                <div className="flex items-center justify-between mt-8">
                  <div className="flex items-center justify-between mt-8">
                    <div className="flex items-start space-x-6">
                      <img src="/images/stamp-avims.svg" alt="stamp" className="w-28 h-28" />
                      <div className="text-sm text-gray-600 mt-6">
                        <p>Thank you for your payment.</p>
                      </div>
                    </div>

                    <div className="text-right">
                      <img src="/images/signature-yordicoder.svg" alt="signature" className="w-56 h-20 object-contain -mb-1" />
                      <div className="mt-1 text-sm font-medium">yordicoder</div>
                      <div className="text-xs text-gray-500">Accounts Manager</div>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default PaymentReceiptSimple;
