import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { 
  CheckCircle, 
  Download, 
  ArrowLeft, 
  CreditCard, 
  FileText, 
  User,
  DollarSign,
  Smartphone,
  Building2,
  Wallet,
  Shield,
  Award,
  Star,
  Sparkles
} from 'lucide-react';
import api from '../../api';

const PaymentReceipt = () => {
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
    // Generate a comprehensive receipt and trigger download
    generatePDFReceipt();
  };

  const generatePDFReceipt = () => {
    // For now, use the browser's print functionality with enhanced styling
    // In a production environment, you might want to use a PDF generation library
    const printWindow = window.open('', '_blank');
    const receiptHTML = generateReceiptHTML();
    
    printWindow.document.write(receiptHTML);
    printWindow.document.close();
    printWindow.focus();
    printWindow.print();
    printWindow.close();
  };

  const generateReceiptHTML = () => {
    const currentDate = new Date().toLocaleString();
    
    return `
      <!DOCTYPE html>
      <html>
      <head>
        <title>Payment Receipt - ${payment?.transactionId}</title>
        <style>
          body { 
            font-family: Arial, sans-serif; 
            margin: 0; 
            padding: 20px; 
            background: white;
            color: #333;
          }
          .receipt-container { 
            max-width: 800px; 
            margin: 0 auto; 
            border: 2px solid #2563eb;
            border-radius: 10px;
            overflow: hidden;
          }
          .header { 
            background: linear-gradient(135deg, #2563eb, #1d4ed8); 
            color: white; 
            padding: 30px; 
            text-align: center; 
          }
          .header h1 { 
            margin: 0 0 10px 0; 
            font-size: 2.5em; 
            font-weight: bold;
          }
          .header p { 
            margin: 5px 0; 
            opacity: 0.9; 
          }
          .content { 
            padding: 30px; 
          }
          .section { 
            margin-bottom: 30px; 
            padding: 20px;
            border: 1px solid #e5e7eb;
            border-radius: 8px;
            background: #f9fafb;
          }
          .section h3 { 
            margin: 0 0 15px 0; 
            color: #1f2937; 
            font-size: 1.2em;
            border-bottom: 2px solid #2563eb;
            padding-bottom: 5px;
          }
          .detail-grid { 
            display: grid; 
            grid-template-columns: 1fr 1fr; 
            gap: 15px; 
          }
          .detail-item { 
            padding: 10px;
            background: white;
            border-radius: 5px;
            border-left: 4px solid #2563eb;
          }
          .detail-label { 
            font-size: 0.9em; 
            color: #6b7280; 
            margin-bottom: 5px;
          }
          .detail-value { 
            font-weight: bold; 
            color: #1f2937;
          }
          .amount-highlight { 
            text-align: center; 
            background: linear-gradient(135deg, #10b981, #059669); 
            color: white; 
            padding: 20px; 
            border-radius: 10px; 
            margin: 20px 0;
          }
          .amount-highlight .amount { 
            font-size: 3em; 
            font-weight: bold; 
            margin: 10px 0;
          }
          .footer { 
            text-align: center; 
            padding: 20px; 
            border-top: 2px solid #e5e7eb; 
            background: #f3f4f6;
          }
          .verification-badge {
            display: inline-block;
            background: #10b981;
            color: white;
            padding: 10px 20px;
            border-radius: 25px;
            font-weight: bold;
            margin: 10px 0;
          }
          @media print {
            body { margin: 0; }
            .receipt-container { border: none; }
          }
        </style>
      </head>
      <body>
        <div class="receipt-container">
          <div class="header">
            <h1>🧾 PAYMENT RECEIPT</h1>
            <p>VIMS Insurance Management System</p>
            <p>Official Payment Confirmation</p>
            <div class="verification-badge">✅ PAYMENT VERIFIED</div>
          </div>
          
          <div class="content">
            <div class="amount-highlight">
              <div class="detail-label">TOTAL AMOUNT PAID</div>
              <div class="amount">${payment?.amount?.toLocaleString()} ${payment?.currency || 'ETB'}</div>
              <div>Payment Status: ${payment?.status?.toUpperCase()}</div>
            </div>

            <div class="section">
              <h3>📋 Transaction Details</h3>
              <div class="detail-grid">
                <div class="detail-item">
                  <div class="detail-label">Transaction ID</div>
                  <div class="detail-value">${payment?.transactionId}</div>
                </div>
                <div class="detail-item">
                  <div class="detail-label">Payment Date</div>
                  <div class="detail-value">${new Date(payment?.paidAt || payment?.createdAt).toLocaleString()}</div>
                </div>
                <div class="detail-item">
                  <div class="detail-label">Payment Method</div>
                  <div class="detail-value">Chapa Payment Gateway</div>
                </div>
                <div class="detail-item">
                  <div class="detail-label">Receipt Generated</div>
                  <div class="detail-value">${currentDate}</div>
                </div>
              </div>
            </div>

            ${payment?.customerId ? `
            <div class="section">
              <h3>👤 Customer Information</h3>
              <div class="detail-grid">
                <div class="detail-item">
                  <div class="detail-label">Customer Name</div>
                  <div class="detail-value">${payment.customerId.fullName || 'N/A'}</div>
                </div>
                <div class="detail-item">
                  <div class="detail-label">Email Address</div>
                  <div class="detail-value">${payment.customerId.email || 'N/A'}</div>
                </div>
                <div class="detail-item">
                  <div class="detail-label">Phone Number</div>
                  <div class="detail-value">${payment.customerId.phone || 'N/A'}</div>
                </div>
                <div class="detail-item">
                  <div class="detail-label">Customer ID</div>
                  <div class="detail-value">${payment.customerId._id?.slice(-8) || 'N/A'}</div>
                </div>
              </div>
            </div>
            ` : ''}

            ${payment?.contractId ? `
            <div class="section">
              <h3>📄 Insurance Contract Details</h3>
              <div class="detail-grid">
                <div class="detail-item">
                  <div class="detail-label">Contract Number</div>
                  <div class="detail-value">${payment.contractId.contractNumber || `#${payment.contractId._id?.slice(-6)}`}</div>
                </div>
                <div class="detail-item">
                  <div class="detail-label">Policy Type</div>
                  <div class="detail-value">${payment.contractId.policyType || 'N/A'}</div>
                </div>
                ${payment.contractId.vehicleDetails ? `
                <div class="detail-item">
                  <div class="detail-label">Vehicle</div>
                  <div class="detail-value">${payment.contractId.vehicleDetails.make} ${payment.contractId.vehicleDetails.model}</div>
                </div>
                <div class="detail-item">
                  <div class="detail-label">Plate Number</div>
                  <div class="detail-value">${payment.contractId.vehicleDetails.plateNumber || 'N/A'}</div>
                </div>
                ` : ''}
              </div>
            </div>
            ` : ''}
          </div>

          <div class="footer">
            <p><strong>This is an official payment receipt from VIMS Insurance</strong></p>
            <p>Receipt ID: ${payment?._id?.slice(-8)} | Generated: ${currentDate}</p>
            <p>📧 support@abayvims.com | 📞 +251 91 123 4567</p>
            <div style="margin-top: 15px; color: #10b981; font-weight: bold;">
              ✅ Payment Verified and Contract Approved
            </div>
          </div>
        </div>
      </body>
      </html>
    `;
  };

  // Payment method icon mapping
  const getPaymentMethodIcon = (method) => {
    const iconMap = {
      'chapa': {
        icon: <CreditCard className="w-6 h-6" />,
        name: 'Chapa Payment Gateway',
        color: 'text-blue-600',
        bgColor: 'bg-blue-100',
        description: 'Secure Digital Payment'
      },
      'mobile_money': {
        icon: <Smartphone className="w-6 h-6" />,
        name: 'Mobile Money',
        color: 'text-green-600',
        bgColor: 'bg-green-100',
        description: 'Mobile Payment Service'
      },
      'bank_transfer': {
        icon: <Building2 className="w-6 h-6" />,
        name: 'Bank Transfer',
        color: 'text-purple-600',
        bgColor: 'bg-purple-100',
        description: 'Direct Bank Transfer'
      },
      'digital_wallet': {
        icon: <Wallet className="w-6 h-6" />,
        name: 'Digital Wallet',
        color: 'text-orange-600',
        bgColor: 'bg-orange-100',
        description: 'Electronic Wallet'
      }
    };
    
    return iconMap[method] || iconMap['chapa'];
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
            <div className="text-red-500 mb-4">
              <FileText className="w-16 h-16 mx-auto" />
            </div>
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

  if (!payment) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-50 to-blue-50 flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 bg-gray-200 rounded-full flex items-center justify-center mx-auto mb-4">
            <FileText className="w-8 h-8 text-gray-400" />
          </div>
          <p className="text-gray-600 text-lg">Payment details not available</p>
        </div>
      </div>
    );
  }

  const paymentMethodInfo = getPaymentMethodIcon(payment.paymentMethod || 'chapa');

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-purple-50 to-pink-50 py-8 relative overflow-hidden">
      {/* Animated Background Elements */}
      <div className="absolute inset-0 overflow-hidden">
        <div className="absolute -top-40 -right-40 w-80 h-80 bg-gradient-to-br from-blue-400 to-purple-500 rounded-full opacity-10 animate-pulse"></div>
        <div className="absolute -bottom-40 -left-40 w-80 h-80 bg-gradient-to-br from-green-400 to-blue-500 rounded-full opacity-10 animate-pulse delay-1000"></div>
      </div>

      <div className="relative z-10 max-w-5xl mx-auto px-4">
        {/* Header Actions - Hide when printing */}
        <div className="flex justify-between items-center mb-8 print:hidden">
          <button
            onClick={handleBackToDashboard}
            className="flex items-center space-x-3 px-6 py-3 bg-white text-gray-700 rounded-xl hover:bg-gray-50 transition-all duration-200 shadow-lg hover:shadow-xl border border-gray-200"
          >
            <ArrowLeft className="w-5 h-5" />
            <span className="font-semibold">Back to Dashboard</span>
          </button>
          
          <button
            onClick={handleDownloadReceipt}
            className="flex items-center space-x-3 px-8 py-4 bg-gradient-to-r from-blue-600 to-purple-700 text-white rounded-xl hover:from-blue-700 hover:to-purple-800 transition-all duration-200 shadow-lg hover:shadow-xl transform hover:-translate-y-1"
          >
            <Download className="w-6 h-6" />
            <span className="font-bold text-lg">Generate Professional Receipt</span>
          </button>
        </div>

        {/* Receipt Content */}
        <div className="bg-white/95 backdrop-blur-sm rounded-3xl shadow-2xl overflow-hidden border border-white/50">
          {/* Receipt Header */}
          <div className="bg-gradient-to-r from-blue-600 via-purple-600 to-indigo-700 px-8 py-8 text-white relative overflow-hidden">
            <div className="absolute inset-0 bg-gradient-to-r from-blue-400/20 to-purple-400/20 animate-pulse"></div>
            <div className="relative flex items-center justify-between">
              <div>
                <div className="flex items-center space-x-4 mb-4">
                  <div className="bg-white/20 rounded-full p-3">
                    <FileText className="w-8 h-8" />
                  </div>
                  <div>
                    <h1 className="text-4xl font-black mb-2">Payment Receipt</h1>
                    <p className="text-blue-100 text-lg font-semibold">VIMS Insurance Management System</p>
                    <p className="text-blue-200 text-sm mt-1">Official Payment Confirmation</p>
                  </div>
                </div>
              </div>
              <div className="text-right">
                <div className="bg-white/20 backdrop-blur-sm rounded-2xl p-6 border border-white/30">
                  <div className="flex items-center justify-center mb-3">
                    <CheckCircle className="w-12 h-12 mr-2" />
                    <Sparkles className="w-6 h-6 text-yellow-300 animate-spin" />
                  </div>
                  <p className="text-xl font-bold mb-1">VERIFIED</p>
                  <p className="text-sm text-blue-100">PAYMENT COMPLETE</p>
                  <div className="flex items-center justify-center mt-2 space-x-1">
                    <Star className="w-4 h-4 text-yellow-300" />
                    <Star className="w-4 h-4 text-yellow-300" />
                    <Star className="w-4 h-4 text-yellow-300" />
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Receipt Body */}
          <div className="p-8">
            {/* Transaction Summary */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-8">
              <div>
                <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
                  <CreditCard className="w-5 h-5 mr-2" />
                  Transaction Details
                </h3>
                <div className="space-y-3">
                  <div>
                    <p className="text-sm text-gray-600">Transaction ID</p>
                    <p className="font-mono text-sm bg-gray-100 px-3 py-1 rounded">
                      {payment.transactionId}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600">Payment Date</p>
                    <p className="font-medium">
                      {new Date(payment.paidAt || payment.createdAt).toLocaleString()}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600">Payment Method</p>
                    <p className="font-medium capitalize">
                      {payment.paymentMethod === 'chapa' ? 'Chapa Payment Gateway' : payment.paymentMethod}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600">Status</p>
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
                      {payment.status}
                    </span>
                  </div>
                </div>
              </div>

              <div>
                <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
                  <DollarSign className="w-5 h-5 mr-2" />
                  Payment Amount
                </h3>
                <div className="bg-green-50 border border-green-200 rounded-lg p-6 text-center">
                  <div className="flex items-center justify-center mb-3">
                    <DollarSign className="w-8 h-8 text-green-600 mr-2" />
                    <span className="text-sm text-green-600 font-semibold">AMOUNT PAID</span>
                  </div>
                  <p className="text-5xl font-bold text-green-700 mb-2">
                    {payment.amount?.toLocaleString()}
                  </p>
                  <p className="text-xl font-semibold text-green-600">
                    {payment.currency || 'ETB'}
                  </p>
                  <div className="mt-4 pt-4 border-t border-green-200">
                    <p className="text-sm text-green-600">Payment Status</p>
                    <div className="flex items-center justify-center mt-1">
                      <CheckCircle className="w-4 h-4 text-green-600 mr-1" />
                      <span className="text-sm font-semibold text-green-700 uppercase">
                        {payment.status}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Customer Information */}
            {payment.customerId && (
              <div className="mb-8">
                <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
                  <User className="w-5 h-5 mr-2" />
                  Customer Information
                </h3>
                <div className="bg-gray-50 rounded-lg p-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <p className="text-sm text-gray-600">Customer Name</p>
                      <p className="font-medium">
                        {payment.customerId.fullName || 'N/A'}
                      </p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-600">Email</p>
                      <p className="font-medium">
                        {payment.customerId.email || 'N/A'}
                      </p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-600">Phone</p>
                      <p className="font-medium">
                        {payment.customerId.phone || 'N/A'}
                      </p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-600">Customer ID</p>
                      <p className="font-mono text-sm">
                        {payment.customerId._id?.slice(-8) || 'N/A'}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Contract Information */}
            {payment.contractId && (
              <div className="mb-8">
                <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
                  <FileText className="w-5 h-5 mr-2" />
                  Contract Information
                </h3>
                <div className="bg-gray-50 rounded-lg p-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <p className="text-sm text-gray-600">Contract Number</p>
                      <p className="font-medium">
                        {payment.contractId.contractNumber || `#${payment.contractId._id?.slice(-6)}`}
                      </p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-600">Policy Type</p>
                      <p className="font-medium capitalize">
                        {payment.contractId.policyType || 'N/A'}
                      </p>
                    </div>
                    {payment.contractId.vehicleDetails && (
                      <>
                        <div>
                          <p className="text-sm text-gray-600">Vehicle</p>
                          <p className="font-medium">
                            {payment.contractId.vehicleDetails.make} {payment.contractId.vehicleDetails.model}
                          </p>
                        </div>
                        <div>
                          <p className="text-sm text-gray-600">Plate Number</p>
                          <p className="font-medium">
                            {payment.contractId.vehicleDetails.plateNumber || 'N/A'}
                          </p>
                        </div>
                      </>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* Payment Notes */}
            {payment.notes && payment.notes.length > 0 && (
              <div className="mb-8">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">Payment Notes</h3>
                <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
                  {payment.notes.map((note, index) => (
                    <div key={index} className="mb-2 last:mb-0">
                      <p className="text-sm text-yellow-800">{note.message}</p>
                      <p className="text-xs text-yellow-600 mt-1">
                        {new Date(note.addedAt).toLocaleString()}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Footer */}
            <div className="border-t pt-6">
              <div className="flex flex-col md:flex-row justify-between items-center">
                <div className="text-center md:text-left mb-4 md:mb-0">
                  <p className="text-sm text-gray-600">
                    This is an official payment receipt from VIMS Insurance
                  </p>
                  <p className="text-xs text-gray-500 mt-1">
                    Generated on {new Date().toLocaleString()}
                  </p>
                </div>
                
                <div className="text-center md:text-right">
                  <div className="flex items-center space-x-2 text-green-600">
                    <CheckCircle className="w-5 h-5" />
                    <span className="font-medium">Payment Verified</span>
                  </div>
                  <p className="text-xs text-gray-500 mt-1">
                    Receipt ID: {payment._id?.slice(-8)}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Print Styles */}
        <style>{`
          @media print {
            body { margin: 0; }
            .print\\:hidden { display: none !important; }
            .bg-gradient-to-r { background: #2563eb !important; }
          }
        `}</style>
      </div>
    </div>
  );
};

export default PaymentReceipt;