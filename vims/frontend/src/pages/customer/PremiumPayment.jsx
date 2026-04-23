import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { 
  FaMoneyBillWave, 
  FaCreditCard, 
  FaMobileAlt,
  FaUniversity,
  FaCheckCircle,
  FaExclamationTriangle,
  FaArrowLeft,
  FaFileContract,
  FaCar,
  FaCalendarAlt,
  FaShieldAlt
} from 'react-icons/fa';
import api from '../../api';
import { formatCurrency } from '../../utils/currency';

const PremiumPayment = ({ user }) => {
  const { contractId } = useParams();
  const navigate = useNavigate();
  const [contract, setContract] = useState(null);
  const [loading, setLoading] = useState(true);
  const [paymentMethod, setPaymentMethod] = useState('card');
  const [paymentLoading, setPaymentLoading] = useState(false);
  const [paymentData, setPaymentData] = useState({
    cardNumber: '',
    expiryDate: '',
    cvv: '',
    cardholderName: '',
    mobileNumber: '',
    bankAccount: '',
    bankName: ''
  });

  useEffect(() => {
    if (contractId) {
      loadContract();
    }
  }, [contractId]);

  const loadContract = async () => {
    try {
      const response = await api.get(`/api/customers/contracts/${contractId}`);
      setContract(response.data?.data);
    } catch (error) {
      console.error('Failed to load contract:', error);
      alert('Failed to load contract details. Please try again.');
      navigate('/customer/contracts');
    } finally {
      setLoading(false);
    }
  };

  const handlePaymentSubmit = async (e) => {
    e.preventDefault();
    setPaymentLoading(true);

    try {

      const policyId = contract.policyId || contract.policy?._id || contract.policyNumber || contract._id;

      const payload = {
        policyId,
        paymentType: 'premium_payment'
      };

      const response = await api.post('/api/payments/initialize', payload);

      if (response.data && response.data.success && response.data.data && response.data.data.paymentUrl) {
        const { paymentUrl } = response.data.data;

        window.open(paymentUrl, '_blank');

        navigate('/customer/contracts');
      } else {
        const msg = (response.data && (response.data.message || response.data.error_msg)) || 'Payment initialization failed';
        alert(msg);
      }
    } catch (error) {
      console.error('Payment initialization failed:', error);
      const serverMsg = error?.response?.data?.message || error?.response?.data?.error_msg;
      alert(serverMsg || 'Payment failed. Please try again or contact support.');
    } finally {
      setPaymentLoading(false);
    }
  };

  const PaymentMethodCard = ({ method, icon, title, description, selected, onClick }) => (
    <div
      onClick={onClick}
      className={`p-4 border-2 rounded-lg cursor-pointer transition-all ${
        selected 
          ? 'border-blue-500 bg-blue-50' 
          : 'border-gray-200 hover:border-gray-300'
      }`}
    >
      <div className="flex items-center mb-2">
        {icon}
        <h3 className="font-semibold text-gray-900 ml-2">{title}</h3>
      </div>
      <p className="text-sm text-gray-600">{description}</p>
    </div>
  );

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading payment details...</p>
        </div>
      </div>
    );
  }

  if (!contract) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <FaExclamationTriangle className="text-red-500 text-6xl mx-auto mb-4" />
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Contract Not Found</h2>
          <p className="text-gray-600 mb-6">The contract you're trying to pay for could not be found.</p>
          <button
            onClick={() => navigate('/customer/contracts')}
            className="bg-blue-600 text-white px-6 py-3 rounded-lg hover:bg-blue-700 transition-colors"
          >
            Back to Contracts
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="mb-8">
          <button
            onClick={() => navigate('/customer/contracts')}
            className="flex items-center text-blue-600 hover:text-blue-800 mb-4"
          >
            <FaArrowLeft className="mr-2" />
            Back to Contracts
          </button>
          <h1 className="text-3xl font-bold text-gray-900">Premium Payment</h1>
          <p className="text-gray-600 mt-1">Complete your insurance premium payment</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Contract Summary */}
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
            <h2 className="text-xl font-semibold text-gray-900 mb-6 flex items-center">
              <FaFileContract className="mr-2 text-blue-600" />
              Contract Summary
            </h2>

            <div className="space-y-4">
              <div className="flex justify-between items-center pb-4 border-b border-gray-100">
                <span className="text-gray-600">Contract Number</span>
                <span className="font-medium text-gray-900">
                  {contract.contractNumber || contract._id?.slice(-6)}
                </span>
              </div>

              <div className="flex justify-between items-center pb-4 border-b border-gray-100">
                <span className="text-gray-600">Customer</span>
                <span className="font-medium text-gray-900">{contract.ownerDetails?.fullName}</span>
              </div>

              <div className="pb-4 border-b border-gray-100">
                <div className="flex items-center mb-2">
                  <FaCar className="text-blue-600 mr-2" />
                  <span className="text-gray-600">Vehicle</span>
                </div>
                <p className="font-medium text-gray-900">
                  {contract.vehicleDetails?.make} {contract.vehicleDetails?.model} ({contract.vehicleDetails?.year})
                </p>
                <p className="text-sm text-gray-500">Plate: {contract.vehicleDetails?.plateNumber}</p>
              </div>

              <div className="pb-4 border-b border-gray-100">
                <div className="flex items-center mb-2">
                  <FaShieldAlt className="text-blue-600 mr-2" />
                  <span className="text-gray-600">Coverage</span>
                </div>
                <p className="font-medium text-gray-900">{contract.coverageDetails?.type}</p>
                <p className="text-sm text-gray-500">
                  {contract.coverageDetails?.startDate} - {contract.coverageDetails?.endDate}
                </p>
              </div>

              <div className="pb-4 border-b border-gray-100">
                <div className="flex items-center mb-2">
                  <FaCalendarAlt className="text-blue-600 mr-2" />
                  <span className="text-gray-600">Policy Period</span>
                </div>
                <p className="font-medium text-gray-900">12 Months</p>
                <p className="text-sm text-gray-500">Annual Premium</p>
              </div>

              {/* Premium Amount */}
              <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                <div className="flex justify-between items-center">
                  <span className="text-green-700 font-medium">Total Premium</span>
                  <span className="text-2xl font-bold text-green-800">
                    {formatCurrency(contract.premiumAmount)}
                  </span>
                </div>
                <p className="text-sm text-green-600 mt-1">Annual payment</p>
              </div>
            </div>
          </div>

          {/* Payment Form */}
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
            <h2 className="text-xl font-semibold text-gray-900 mb-6 flex items-center">
              <FaMoneyBillWave className="mr-2 text-green-600" />
              Payment Method
            </h2>

            <form onSubmit={handlePaymentSubmit} className="space-y-6">
              {/* Payment Method Selection */}
              <div className="space-y-4">
                <h3 className="font-medium text-gray-900">Choose Payment Method</h3>
                
                <div className="grid grid-cols-1 gap-4">
                  <PaymentMethodCard
                    method="card"
                    icon={<FaCreditCard className="text-blue-600 text-xl" />}
                    title="Credit/Debit Card"
                    description="Pay securely with your credit or debit card"
                    selected={paymentMethod === 'card'}
                    onClick={() => setPaymentMethod('card')}
                  />
                  
                  <PaymentMethodCard
                    method="mobile"
                    icon={<FaMobileAlt className="text-green-600 text-xl" />}
                    title="Mobile Money"
                    description="Pay with M-Birr, HelloCash, or other mobile wallets"
                    selected={paymentMethod === 'mobile'}
                    onClick={() => setPaymentMethod('mobile')}
                  />
                  
                  <PaymentMethodCard
                    method="bank"
                    icon={<FaUniversity className="text-purple-600 text-xl" />}
                    title="Bank Transfer"
                    description="Direct bank transfer or online banking"
                    selected={paymentMethod === 'bank'}
                    onClick={() => setPaymentMethod('bank')}
                  />
                </div>
              </div>

              {/* Payment Details Form */}
              {paymentMethod === 'card' && (
                <div className="space-y-4">
                  <h3 className="font-medium text-gray-900">Card Details</h3>
                  
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Cardholder Name
                    </label>
                    <input
                      type="text"
                      required
                      value={paymentData.cardholderName}
                      onChange={(e) => setPaymentData(prev => ({ ...prev, cardholderName: e.target.value }))}
                      className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      placeholder="John Doe"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Card Number
                    </label>
                    <input
                      type="text"
                      required
                      value={paymentData.cardNumber}
                      onChange={(e) => setPaymentData(prev => ({ ...prev, cardNumber: e.target.value }))}
                      className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      placeholder="1234 5678 9012 3456"
                      maxLength="19"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Expiry Date
                      </label>
                      <input
                        type="text"
                        required
                        value={paymentData.expiryDate}
                        onChange={(e) => setPaymentData(prev => ({ ...prev, expiryDate: e.target.value }))}
                        className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        placeholder="MM/YY"
                        maxLength="5"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        CVV
                      </label>
                      <input
                        type="text"
                        required
                        value={paymentData.cvv}
                        onChange={(e) => setPaymentData(prev => ({ ...prev, cvv: e.target.value }))}
                        className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        placeholder="123"
                        maxLength="4"
                      />
                    </div>
                  </div>
                </div>
              )}

              {paymentMethod === 'mobile' && (
                <div className="space-y-4">
                  <h3 className="font-medium text-gray-900">Mobile Money Details</h3>
                  
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Mobile Number
                    </label>
                    <input
                      type="tel"
                      required
                      value={paymentData.mobileNumber}
                      onChange={(e) => setPaymentData(prev => ({ ...prev, mobileNumber: e.target.value }))}
                      className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      placeholder="+251-9XX-XXX-XXX"
                    />
                  </div>
                </div>
              )}

              {paymentMethod === 'bank' && (
                <div className="space-y-4">
                  <h3 className="font-medium text-gray-900">Bank Transfer Details</h3>
                  
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Bank Name
                    </label>
                    <select
                      required
                      value={paymentData.bankName}
                      onChange={(e) => setPaymentData(prev => ({ ...prev, bankName: e.target.value }))}
                      className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    >
                      <option value="">Select Bank</option>
                      <option value="CBE">Commercial Bank of Ethiopia</option>
                      <option value="DBE">Development Bank of Ethiopia</option>
                      <option value="AIB">Awash International Bank</option>
                      <option value="BOA">Bank of Abyssinia</option>
                      <option value="UB">United Bank</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Account Number
                    </label>
                    <input
                      type="text"
                      required
                      value={paymentData.bankAccount}
                      onChange={(e) => setPaymentData(prev => ({ ...prev, bankAccount: e.target.value }))}
                      className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      placeholder="Account number"
                    />
                  </div>
                </div>
              )}

              {/* Payment Summary */}
              <div className="bg-gray-50 p-4 rounded-lg">
                <div className="flex justify-between items-center mb-2">
                  <span className="text-gray-600">Premium Amount</span>
                  <span className="font-medium text-gray-900">{formatCurrency(contract.premiumAmount)}</span>
                </div>
                <div className="flex justify-between items-center mb-2">
                  <span className="text-gray-600">Processing Fee</span>
                  <span className="font-medium text-gray-900">Free</span>
                </div>
                <div className="border-t border-gray-200 pt-2">
                  <div className="flex justify-between items-center">
                    <span className="font-semibold text-gray-900">Total Amount</span>
                    <span className="text-xl font-bold text-green-600">{formatCurrency(contract.premiumAmount)}</span>
                  </div>
                </div>
              </div>

              {/* Submit Button */}
              <button
                type="submit"
                disabled={paymentLoading}
                className="w-full bg-green-600 text-white py-3 px-6 rounded-lg font-semibold hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center"
              >
                {paymentLoading ? (
                  <>
                    <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white mr-2"></div>
                    Processing Payment...
                  </>
                ) : (
                  <>
                    <FaCheckCircle className="mr-2" />
                    Pay {formatCurrency(contract.premiumAmount)}
                  </>
                )}
              </button>

              <p className="text-xs text-gray-500 text-center">
                Your payment is secured with 256-bit SSL encryption. 
                By proceeding, you agree to our terms and conditions.
              </p>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
};

export default PremiumPayment;
