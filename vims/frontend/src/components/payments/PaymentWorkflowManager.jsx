import React, { useState, useEffect } from 'react';
import {
  FaMoneyBillWave,
  FaClock,
  FaCheckCircle,
  FaExclamationTriangle,
  FaEye,
  FaEnvelope,
  FaSms,
  FaCalendarAlt,
  FaUser,
  FaCar,
  FaFileContract,
  FaSpinner,
  FaEdit,
  FaTimes
} from 'react-icons/fa';
import axios from 'axios';
import { API_BASE } from '../../api/auth';

const PaymentWorkflowManager = ({ contractId, onClose, onPaymentSet }) => {
  const [contract, setContract] = useState(null);
  const [paymentAmount, setPaymentAmount] = useState('');
  const [currency, setCurrency] = useState('ETB');
  const [paymentDeadline, setPaymentDeadline] = useState('');
  const [notes, setNotes] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    if (contractId) {
      fetchContractDetails();
    }
  }, [contractId]);

  const fetchContractDetails = async () => {
    try {
      setLoading(true);
      const token = JSON.parse(localStorage.getItem('user'))?.token;
      
      const response = await axios.get(`${API_BASE}/api/staff/contracts/${contractId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });

      if (response.data.success) {
        setContract(response.data.data);
        const defaultDeadline = new Date();
        defaultDeadline.setDate(defaultDeadline.getDate() + 7);
        setPaymentDeadline(defaultDeadline.toISOString().split('T')[0]);
      }
    } catch (error) {
      console.error('Error fetching contract:', error);
      setError('Failed to load contract details');
    } finally {
      setLoading(false);
    }
  };

  const handleSetPaymentAmount = async (e) => {
    e.preventDefault();
    
    if (!paymentAmount || parseFloat(paymentAmount) <= 0) {
      setError('Please enter a valid payment amount');
      return;
    }

    try {
      setSubmitting(true);
      setError('');
      
      const token = JSON.parse(localStorage.getItem('user'))?.token;
      
      const response = await axios.post(
        `${API_BASE}/api/payment-workflow/contracts/${contractId}/set-payment`,
        {
          amount: parseFloat(paymentAmount),
          currency,
          paymentDeadline,
          notes
        },
        {
          headers: { Authorization: `Bearer ${token}` }
        }
      );

      if (response.data.success) {
        setSuccess('Payment amount set and reminder sent to customer successfully!');
        if (onPaymentSet) {
          onPaymentSet(response.data.data);
        }
        setTimeout(() => {
          onClose();
        }, 2000);
      }
    } catch (error) {
      console.error('Error setting payment amount:', error);
      setError(error.response?.data?.message || 'Failed to set payment amount');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
        <div className="bg-white rounded-2xl p-8 max-w-md w-full mx-4">
          <div className="text-center">
            <FaSpinner className="animate-spin text-4xl text-blue-600 mx-auto mb-4" />
            <p className="text-gray-600">Loading contract details...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-200">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center">
              <FaMoneyBillWave className="text-blue-600" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-gray-900">Set Payment Amount</h2>
              <p className="text-sm text-gray-500">Configure payment for contract</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-gray-100 transition-colors"
          >
            <FaTimes className="text-gray-500" />
          </button>
        </div>

        {/* Contract Information */}
        {contract && (
          <div className="p-6 border-b border-gray-200">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Contract Information</h3>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-3">
                <div className="flex items-center space-x-3">
                  <FaFileContract className="text-blue-600" />
                  <div>
                    <p className="text-sm text-gray-500">Contract Number</p>
                    <p className="font-semibold">{contract.contractNumber}</p>
                  </div>
                </div>
                
                <div className="flex items-center space-x-3">
                  <FaUser className="text-green-600" />
                  <div>
                    <p className="text-sm text-gray-500">Customer</p>
                    <p className="font-semibold">{contract.ownerDetails?.fullName}</p>
                    <p className="text-sm text-gray-500">{contract.ownerDetails?.email}</p>
                  </div>
                </div>
              </div>
              
              <div className="space-y-3">
                <div className="flex items-center space-x-3">
                  <FaCar className="text-purple-600" />
                  <div>
                    <p className="text-sm text-gray-500">Vehicle</p>
                    <p className="font-semibold">
                      {contract.vehicleDetails?.make} {contract.vehicleDetails?.model}
                    </p>
                    <p className="text-sm text-gray-500">{contract.vehicleDetails?.plateNumber}</p>
                  </div>
                </div>
                
                <div className="flex items-center space-x-3">
                  <FaCheckCircle className="text-indigo-600" />
                  <div>
                    <p className="text-sm text-gray-500">Policy Type</p>
                    <p className="font-semibold">{contract.policyType}</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Payment Form */}
        <div className="p-6">
          {error && (
            <div className="mb-4 p-4 bg-red-50 border border-red-200 rounded-lg flex items-center space-x-3">
              <FaExclamationTriangle className="text-red-600" />
              <p className="text-red-800">{error}</p>
            </div>
          )}

          {success && (
            <div className="mb-4 p-4 bg-green-50 border border-green-200 rounded-lg flex items-center space-x-3">
              <FaCheckCircle className="text-green-600" />
              <p className="text-green-800">{success}</p>
            </div>
          )}

          <form onSubmit={handleSetPaymentAmount} className="space-y-6">
            
            {/* Payment Amount */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Payment Amount *
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0.01"
                  value={paymentAmount}
                  onChange={(e) => setPaymentAmount(e.target.value)}
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors"
                  placeholder="Enter payment amount"
                  required
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Currency
                </label>
                <select
                  value={currency}
                  onChange={(e) => setCurrency(e.target.value)}
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors"
                >
                  <option value="ETB">ETB (Ethiopian Birr)</option>
                  <option value="USD">USD (US Dollar)</option>
                </select>
              </div>
            </div>

            {/* Payment Deadline */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Payment Deadline *
              </label>
              <div className="relative">
                <FaCalendarAlt className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
                <input
                  type="date"
                  value={paymentDeadline}
                  onChange={(e) => setPaymentDeadline(e.target.value)}
                  min={new Date().toISOString().split('T')[0]}
                  className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors"
                  required
                />
              </div>
            </div>

            {/* Notes */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Notes (Optional)
              </label>
              <textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                rows={3}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors resize-none"
                placeholder="Add any additional notes for the customer..."
              />
            </div>

            {/* Notification Info */}
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
              <h4 className="font-semibold text-blue-900 mb-2">What happens next?</h4>
              <div className="space-y-2 text-sm text-blue-800">
                <div className="flex items-center space-x-2">
                  <FaEnvelope className="text-blue-600" />
                  <span>Customer will receive payment reminder via email</span>
                </div>
                <div className="flex items-center space-x-2">
                  <FaSms className="text-blue-600" />
                  <span>SMS notification will be sent to customer's phone</span>
                </div>
                <div className="flex items-center space-x-2">
                  <FaClock className="text-blue-600" />
                  <span>Payment deadline will be enforced automatically</span>
                </div>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex items-center justify-end space-x-4 pt-4">
              <button
                type="button"
                onClick={onClose}
                className="px-6 py-3 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
                disabled={submitting}
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting || !paymentAmount}
                className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center space-x-2"
              >
                {submitting ? (
                  <>
                    <FaSpinner className="animate-spin" />
                    <span>Setting Payment...</span>
                  </>
                ) : (
                  <>
                    <FaMoneyBillWave />
                    <span>Set Payment & Send Reminder</span>
                  </>
                )}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default PaymentWorkflowManager;
