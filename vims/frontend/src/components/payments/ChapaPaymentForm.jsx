import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { 
  FaCreditCard, 
  FaShieldAlt, 
  FaSpinner, 
  FaCheckCircle, 
  FaExclamationTriangle,
  FaCar,
  FaFileContract,
  FaLock
} from 'react-icons/fa';
import api from '../../api';

const ChapaPaymentForm = () => {
  const navigate = useNavigate();
  const { contractId } = useParams();
  
  const [loading, setLoading] = useState(false);
  const [contract, setContract] = useState(null);
  const [paymentAmount, setPaymentAmount] = useState('');
  const [description, setDescription] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    fetchContractDetails();
  }, [contractId]);

  const fetchContractDetails = async () => {
    try {
      setLoading(true);
      const response = await api.get(`/customer/contracts/${contractId}`);
      if (response.data.success) {
        const contractData = response.data.data;
        setContract(contractData);
        const defaultAmount = contractData.premiumAmount || 
                             contractData.premiumCalculation?.annualPremiumAmount || 
                             contractData.paymentAmount || 0;
        
        if (defaultAmount > 0) {
          setPaymentAmount(defaultAmount.toString());
          setDescription(`Payment for contract ${contractData.contractNumber}`);
        } else {

          setError('No payment amount has been set for this contract. Please contact staff to set the payment amount.');
        }
      }
    } catch (error) {
      console.error('Error fetching contract:', error);
      setError('Failed to load contract details');
    } finally {
      setLoading(false);
    }
  };

  const handlePayment = async (e) => {
    e.preventDefault();
    
    if (!paymentAmount || parseFloat(paymentAmount) <= 0) {
      setError('Payment amount has not been set by staff. Please contact staff to set the payment amount for this contract.');
      return;
    }

    try {
      setLoading(true);
      setError('');
      
      const paymentData = {
        contractId,
        amount: parseFloat(paymentAmount),
        description: description || `Payment for contract ${contract.contractNumber}`
      };

      const response = await api.post('/payments/initialize', paymentData);
      
      if (response.data.success) {

        window.location.href = response.data.data.checkoutUrl;
      } else {
        setError(response.data.message || 'Failed to initialize payment');
      }
    } catch (error) {
      console.error('Payment initialization error:', error);
      if (error.response?.status === 400) {
        const errorMessage = error.response.data?.message;
        if (errorMessage?.includes('Payment amount must be exactly')) {
          setError('The payment amount you entered does not match the required amount set by staff. Please pay the exact amount shown above.');
        } else if (errorMessage?.includes('not eligible for payment')) {
          setError('This contract is not currently eligible for payment. Please contact staff for assistance.');
        } else {
          setError(errorMessage || 'Payment validation failed. Please check the payment details.');
        }
      } else {
        setError(error.response?.data?.message || 'Failed to initialize payment. Please try again or contact support.');
      }
    } finally {
      setLoading(false);
    }
  };

  if (loading && !contract) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <FaSpinner className="animate-spin text-4xl text-blue-600 mx-auto mb-4" />
          <p className="text-gray-600">Loading contract details...</p>
        </div>
      </div>
    );
  }

  if (!contract) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <FaExclamationTriangle className="text-4xl text-red-500 mx-auto mb-4" />
          <h2 className="text-xl font-bold text-gray-900 mb-2">Contract Not Found</h2>
          <p className="text-gray-600 mb-4">The contract you're trying to pay for could not be found.</p>
          <button
            onClick={() => navigate('/customer/contracts')}
            className="bg-blue-600 text-white px-6 py-2 rounded-lg hover:bg-blue-700 transition-colors"
          >
            Back to Contracts
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-4xl mx-auto px-4">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Secure Payment</h1>
          <p className="text-gray-600">Complete your insurance payment securely with Chapa</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Contract Details */}
          <div className="bg-white rounded-lg shadow-md p-6">
            <div className="flex items-center mb-6">
              <FaFileContract className="text-2xl text-blue-600 mr-3" />
              <h2 className="text-xl font-bold text-gray-900">Contract Details</h2>
            </div>

            <div className="space-y-4">
              <div className="flex justify-between items-center py-2 border-b border-gray-200">
                <span className="text-gray-600">Contract Number:</span>
                <span className="font-medium text-gray-900">{contract.contractNumber}</span>
              </div>
              
              <div className="flex justify-between items-center py-2 border-b border-gray-200">
                <span className="text-gray-600">Policy Type:</span>
                <span className="font-medium text-gray-900">{contract.policyType}</span>
              </div>

              {contract.vehicleDetails && (
                <>
                  <div className="flex items-center mt-6 mb-4">
                    <FaCar className="text-xl text-green-600 mr-2" />
                    <h3 className="text-lg font-semibold text-gray-900">Vehicle Information</h3>
                  </div>
                  
                  <div className="bg-gray-50 rounded-lg p-4 space-y-2">
                    <div className="flex justify-between">
                      <span className="text-gray-600">Vehicle:</span>
                      <span className="font-medium">{contract.vehicleDetails.make} {contract.vehicleDetails.model}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Year:</span>
                      <span className="font-medium">{contract.vehicleDetails.year}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Plate Number:</span>
                      <span className="font-medium">{contract.vehicleDetails.plateNumber}</span>
                    </div>
                  </div>
                </>
              )}

              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mt-6">
                <div className="flex items-center mb-2">
                  <FaShieldAlt className="text-blue-600 mr-2" />
                  <span className="font-medium text-blue-900">Required Payment Amount</span>
                </div>
                <div className="text-2xl font-bold text-blue-900">
                  {paymentAmount && parseFloat(paymentAmount) > 0 ? 
                    `${parseFloat(paymentAmount).toLocaleString()} ETB` : 
                    'Amount not set by staff'}
                </div>
                {paymentAmount && parseFloat(paymentAmount) > 0 ? null : (
                  <p className="text-sm text-red-700 mt-2">
                    Please contact staff to set the payment amount for this contract before proceeding.
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* Payment Form */}
          <div className="bg-white rounded-lg shadow-md p-6">
            <div className="flex items-center mb-6">
              <FaCreditCard className="text-2xl text-green-600 mr-3" />
              <h2 className="text-xl font-bold text-gray-900">Payment Information</h2>
            </div>

            {error && (
              <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-6">
                <div className="flex items-center">
                  <FaExclamationTriangle className="text-red-600 mr-2" />
                  <span className="text-red-800">{error}</span>
                </div>
              </div>
            )}

            {success && (
              <div className="bg-green-50 border border-green-200 rounded-lg p-4 mb-6">
                <div className="flex items-center">
                  <FaCheckCircle className="text-green-600 mr-2" />
                  <span className="text-green-800">{success}</span>
                </div>
              </div>
            )}

            <form onSubmit={handlePayment} className="space-y-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Payment Amount (ETB) *
                </label>
                <div className="relative">
                  <input
                    type="text"
                    value={paymentAmount ? `${parseFloat(paymentAmount).toLocaleString()} ETB` : ''}
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg bg-gray-100 cursor-not-allowed font-semibold text-lg"
                    readOnly
                    disabled
                  />
                  <div className="absolute right-3 top-3">
                    <FaLock className="text-gray-500" />
                  </div>
                </div>
                
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Payment Description
                </label>
                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  rows="3"
                  placeholder="Optional payment description"
                />
              </div>

              {/* Full Payment Notice */}
              

              {/* Security Notice */}
              <div className="bg-gray-50 border border-gray-200 rounded-lg p-4">
                <div className="flex items-start">
                  <FaLock className="text-gray-600 mr-3 mt-1" />
                  <div>
                    <h4 className="font-medium text-gray-900 mb-1">Secure Payment</h4>
                    <p className="text-sm text-gray-600">
                      Your payment will be processed securely through Chapa Payment Gateway. 
                      You will be redirected to complete the payment on Chapa's secure platform.
                    </p>
                  </div>
                </div>
              </div>

              {/* Payment Methods Info */}
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                <h4 className="font-medium text-blue-900 mb-2">Accepted Payment Methods</h4>
                <div className="text-sm text-blue-800 space-y-1">
                  <p>• Bank Transfer (CBE, Dashen, Awash, etc.)</p>
                  <p>• Mobile Money (Telebirr, M-Birr)</p>
                  <p>• Credit/Debit Cards</p>
                  <p>• Digital Wallets</p>
                </div>
              </div>

              <div className="flex space-x-4">
                <button
                  type="button"
                  onClick={() => navigate('/customer/contracts')}
                  className="flex-1 bg-gray-300 text-gray-700 py-3 px-6 rounded-lg hover:bg-gray-400 transition-colors font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading || !paymentAmount || parseFloat(paymentAmount) <= 0}
                  className="flex-1 bg-blue-600 text-white py-3 px-6 rounded-lg hover:bg-blue-700 transition-colors font-medium disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center"
                >
                  {loading ? (
                    <>
                      <FaSpinner className="animate-spin mr-2" />
                      Processing...
                    </>
                  ) : !paymentAmount || parseFloat(paymentAmount) <= 0 ? (
                    <>
                      <FaExclamationTriangle className="mr-2" />
                      Amount Not Set
                    </>
                  ) : (
                    <>
                      <FaCreditCard className="mr-2" />
                      Pay with Chapa
                    </>
                  )}
                </button>
              </div>
            </form>

            {/* Terms */}
            <div className="mt-6 text-xs text-gray-500 text-center">
              By proceeding with payment, you agree to our{' '}
              <a href="/terms" className="text-blue-600 hover:underline">Terms of Service</a>
              {' '}and{' '}
              <a href="/privacy" className="text-blue-600 hover:underline">Privacy Policy</a>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ChapaPaymentForm;
