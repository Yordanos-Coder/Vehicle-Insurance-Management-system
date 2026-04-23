import React, { useState, useEffect } from 'react';
import { 
  FaCreditCard, 
  FaUniversity, 
  FaMobile,
  FaLock,
  FaCheckCircle,
  FaExclamationTriangle,
  FaSpinner
} from 'react-icons/fa';
import api from '../../api';
import { formatCurrency } from '../../utils/currency';

const PaymentForm = ({ policyId, amount, onPaymentSuccess, onCancel }) => {
  const [paymentMethod, setPaymentMethod] = useState('card');
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});
  const [paymentData, setPaymentData] = useState({

    cardNumber: '',
    expiryDate: '',
    cvv: '',
    cardholderName: '',
    bankName: '',
    accountNumber: '',
    routingNumber: '',
    mobileProvider: 'telebirr',
    mobileNumber: '',
    billingAddress: {
      street: '',
      city: '',
      state: '',
      zipCode: '',
      country: 'Ethiopia'
    }
  });

  const paymentMethods = [
    { id: 'card', name: 'Credit/Debit Card', icon: FaCreditCard },
    { id: 'bank', name: 'Bank Transfer', icon: FaUniversity },
    { id: 'mobile', name: 'Mobile Money', icon: FaMobile }
  ];

  const mobileProviders = [
    { id: 'telebirr', name: 'TeleBirr' },
    { id: 'cbepay', name: 'CBE Pay' },
    { id: 'mpesa', name: 'M-Pesa' },
    { id: 'ebirr', name: 'E-Birr' }
  ];

  const validatePayment = () => {
    const newErrors = {};

    if (paymentMethod === 'card') {
      if (!paymentData.cardNumber) newErrors.cardNumber = 'Card number is required';
      if (!paymentData.expiryDate) newErrors.expiryDate = 'Expiry date is required';
      if (!paymentData.cvv) newErrors.cvv = 'CVV is required';
      if (!paymentData.cardholderName) newErrors.cardholderName = 'Cardholder name is required';
    } else if (paymentMethod === 'bank') {
      if (!paymentData.bankName) newErrors.bankName = 'Bank name is required';
      if (!paymentData.accountNumber) newErrors.accountNumber = 'Account number is required';
    } else if (paymentMethod === 'mobile') {
      if (!paymentData.mobileNumber) newErrors.mobileNumber = 'Mobile number is required';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handlePayment = async () => {
    if (!validatePayment()) return;

    setLoading(true);
    try {
      const response = await api.post('/api/payments/process', {
        policyId,
        amount,
        paymentMethod,
        paymentData
      });

      if (response.data.success) {
        onPaymentSuccess(response.data.data);
      } else {
        alert('Payment failed: ' + response.data.message);
      }
    } catch (error) {
      console.error('Payment error:', error);
      alert('Payment processing failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const updatePaymentData = (field, value) => {
    setPaymentData(prev => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors(prev => ({ ...prev, [field]: null }));
    }
  };

  const updateBillingAddress = (field, value) => {
    setPaymentData(prev => ({
      ...prev,
      billingAddress: { ...prev.billingAddress, [field]: value }
    }));
  };

  const formatCardNumber = (value) => {
    const v = value.replace(/\s+/g, '').replace(/[^0-9]/gi, '');
    const matches = v.match(/\d{4,16}/g);
    const match = matches && matches[0] || '';
    const parts = [];
    for (let i = 0, len = match.length; i < len; i += 4) {
      parts.push(match.substring(i, i + 4));
    }
    if (parts.length) {
      return parts.join(' ');
    } else {
      return v;
    }
  };

  const formatExpiryDate = (value) => {
    const v = value.replace(/\D/g, '');
    if (v.length >= 2) {
      return v.substring(0, 2) + '/' + v.substring(2, 4);
    }
    return v;
  };

  return (
    <div className="bg-white rounded-lg shadow-lg p-6 max-w-2xl mx-auto">
      <div className="mb-6">
        <h2 className="text-2xl font-bold text-gray-900 mb-2">Payment Details</h2>
        <div className="bg-blue-50 p-4 rounded-lg">
          <div className="flex justify-between items-center">
            <span className="text-gray-700">Amount to Pay:</span>
            <span className="text-2xl font-bold text-blue-600">{formatCurrency(amount)}</span>
          </div>
        </div>
      </div>

      {/* Payment Method Selection */}
      <div className="mb-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Select Payment Method</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {paymentMethods.map((method) => {
            const IconComponent = method.icon;
            return (
              <button
                key={method.id}
                onClick={() => setPaymentMethod(method.id)}
                className={`p-4 border-2 rounded-lg transition-all ${
                  paymentMethod === method.id
                    ? 'border-blue-500 bg-blue-50 text-blue-700'
                    : 'border-gray-200 hover:border-gray-300'
                }`}
              >
                <IconComponent className="w-6 h-6 mx-auto mb-2" />
                <span className="text-sm font-medium">{method.name}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Payment Forms */}
      {paymentMethod === 'card' && (
        <div className="space-y-4">
          <h3 className="text-lg font-semibold text-gray-900">Card Information</h3>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Card Number *
            </label>
            <input
              type="text"
              value={paymentData.cardNumber}
              onChange={(e) => updatePaymentData('cardNumber', formatCardNumber(e.target.value))}
              className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              placeholder="1234 5678 9012 3456"
              maxLength="19"
            />
            {errors.cardNumber && <p className="text-red-500 text-sm mt-1">{errors.cardNumber}</p>}
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Expiry Date *
              </label>
              <input
                type="text"
                value={paymentData.expiryDate}
                onChange={(e) => updatePaymentData('expiryDate', formatExpiryDate(e.target.value))}
                className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                placeholder="MM/YY"
                maxLength="5"
              />
              {errors.expiryDate && <p className="text-red-500 text-sm mt-1">{errors.expiryDate}</p>}
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                CVV *
              </label>
              <input
                type="text"
                value={paymentData.cvv}
                onChange={(e) => updatePaymentData('cvv', e.target.value.replace(/\D/g, '').substring(0, 4))}
                className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                placeholder="123"
                maxLength="4"
              />
              {errors.cvv && <p className="text-red-500 text-sm mt-1">{errors.cvv}</p>}
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Cardholder Name *
            </label>
            <input
              type="text"
              value={paymentData.cardholderName}
              onChange={(e) => updatePaymentData('cardholderName', e.target.value)}
              className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              placeholder="John Doe"
            />
            {errors.cardholderName && <p className="text-red-500 text-sm mt-1">{errors.cardholderName}</p>}
          </div>
        </div>
      )}

      {paymentMethod === 'bank' && (
        <div className="space-y-4">
          <h3 className="text-lg font-semibold text-gray-900">Bank Transfer Information</h3>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Bank Name *
            </label>
            <select
              value={paymentData.bankName}
              onChange={(e) => updatePaymentData('bankName', e.target.value)}
              className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
            >
              <option value="">Select Bank</option>
              <option value="cbe">Commercial Bank of Ethiopia</option>
              <option value="dashen">Dashen Bank</option>
              <option value="awash">Awash Bank</option>
              <option value="boa">Bank of Abyssinia</option>
              <option value="nib">Nib International Bank</option>
              <option value="wegagen">Wegagen Bank</option>
            </select>
            {errors.bankName && <p className="text-red-500 text-sm mt-1">{errors.bankName}</p>}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Account Number *
            </label>
            <input
              type="text"
              value={paymentData.accountNumber}
              onChange={(e) => updatePaymentData('accountNumber', e.target.value)}
              className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              placeholder="1234567890"
            />
            {errors.accountNumber && <p className="text-red-500 text-sm mt-1">{errors.accountNumber}</p>}
          </div>

          <div className="bg-yellow-50 p-4 rounded-lg">
            <div className="flex items-start">
              <FaExclamationTriangle className="text-yellow-600 mt-1 mr-3" />
              <div>
                <h4 className="font-medium text-yellow-900">Bank Transfer Instructions</h4>
                <p className="text-yellow-800 text-sm mt-1">
                  After clicking "Process Payment", you will receive bank transfer details. 
                  Please complete the transfer within 24 hours to activate your policy.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {paymentMethod === 'mobile' && (
        <div className="space-y-4">
          <h3 className="text-lg font-semibold text-gray-900">Mobile Money Information</h3>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Mobile Provider *
            </label>
            <select
              value={paymentData.mobileProvider}
              onChange={(e) => updatePaymentData('mobileProvider', e.target.value)}
              className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
            >
              {mobileProviders.map(provider => (
                <option key={provider.id} value={provider.id}>{provider.name}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Mobile Number *
            </label>
            <input
              type="tel"
              value={paymentData.mobileNumber}
              onChange={(e) => updatePaymentData('mobileNumber', e.target.value)}
              className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              placeholder="+251-9XX-XXX-XXX"
            />
            {errors.mobileNumber && <p className="text-red-500 text-sm mt-1">{errors.mobileNumber}</p>}
          </div>

          <div className="bg-blue-50 p-4 rounded-lg">
            <div className="flex items-start">
              <FaMobile className="text-blue-600 mt-1 mr-3" />
              <div>
                <h4 className="font-medium text-blue-900">Mobile Payment Process</h4>
                <p className="text-blue-800 text-sm mt-1">
                  You will receive a payment request on your mobile device. 
                  Please approve the transaction to complete your payment.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Security Notice */}
      <div className="mt-6 bg-gray-50 p-4 rounded-lg">
        <div className="flex items-center">
          <FaLock className="text-gray-600 mr-2" />
          <span className="text-sm text-gray-700">
            Your payment information is encrypted and secure. We never store your payment details.
          </span>
        </div>
      </div>

      {/* Action Buttons */}
      <div className="mt-6 flex justify-end space-x-4">
        <button
          onClick={onCancel}
          className="px-6 py-3 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 transition-colors"
        >
          Cancel
        </button>
        <button
          onClick={handlePayment}
          disabled={loading}
          className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 flex items-center"
        >
          {loading ? (
            <>
              <FaSpinner className="animate-spin mr-2" />
              Processing...
            </>
          ) : (
            <>
              <FaLock className="mr-2" />
              Process Payment
            </>
          )}
        </button>
      </div>
    </div>
  );
};

export default PaymentForm;
