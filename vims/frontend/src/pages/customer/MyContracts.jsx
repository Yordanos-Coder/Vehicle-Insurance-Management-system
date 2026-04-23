import React, { useState, useEffect } from 'react';
import { 
  FaFileContract, 
  FaMoneyBillWave, 
  FaEye, 
  FaDownload,
  FaClock,
  FaCheckCircle,
  FaExclamationTriangle,
  FaComments,
  FaBell,
  FaShieldAlt,
  FaCar,
  FaInfoCircle,
  FaTimes,
  FaUser
} from 'react-icons/fa';
import api from '../../api';
import { formatCurrency } from '../../utils/currency';

const MyContracts = ({ user }) => {
  const [contracts, setContracts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedContract, setSelectedContract] = useState(null);
  const [showDetails, setShowDetails] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [activeTab, setActiveTab] = useState('all');

  useEffect(() => {
    loadContracts();
    loadNotifications();
  }, []);

  const loadContracts = async () => {
    try {
      const response = await api.get('/customers/contracts');
      setContracts(response.data?.data || []);
    } catch (error) {
      console.error('Failed to load contracts:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadNotifications = async () => {
    try {
      const response = await api.get('/customers/notifications');
      setNotifications(response.data?.data || []);
    } catch (error) {
      console.error('Failed to load notifications:', error);
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'active': 
      case 'payment_completed': return 'bg-green-100 text-green-800';
      case 'pending_review': 
      case 'draft':
      case 'admin_review': return 'bg-yellow-100 text-yellow-800';
      case 'payment_pending': 
      case 'premium_calculated': return 'bg-blue-100 text-blue-800';
      case 'approved': return 'bg-green-100 text-green-800';
      case 'rejected': return 'bg-red-100 text-red-800';
      case 'expired': return 'bg-gray-100 text-gray-800';
      case 'paid': return 'bg-purple-100 text-purple-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case 'active': 
      case 'payment_completed': return <FaCheckCircle className="text-green-600" />;
      case 'pending_review': 
      case 'draft':
      case 'admin_review': return <FaClock className="text-yellow-600" />;
      case 'payment_pending': 
      case 'premium_calculated': return <FaMoneyBillWave className="text-blue-600" />;
      case 'approved': return <FaCheckCircle className="text-green-600" />;
      case 'rejected': return <FaTimes className="text-red-600" />;
      case 'expired': return <FaClock className="text-gray-600" />;
      case 'paid': return <FaCheckCircle className="text-purple-600" />;
      default: return <FaClock className="text-gray-600" />;
    }
  };

  const getSimpleProgress = (contract) => {
    if (['active', 'payment_completed'].includes(contract.status)) {
      return { step: 4, total: 4, label: 'Policy Active', color: 'green' };
    }
    if (contract.premiumAmount && contract.status === 'payment_pending') {
      return { step: 3, total: 4, label: 'Payment Required', color: 'blue' };
    }
    if (contract.premiumAmount) {
      return { step: 2, total: 4, label: 'Premium Calculated', color: 'yellow' };
    }
    return { step: 1, total: 4, label: 'Under Review', color: 'gray' };
  };

  const filteredContracts = contracts.filter(contract => {
    if (activeTab === 'all') return true;
    if (activeTab === 'pending') return ['pending_review', 'draft', 'premium_calculated', 'payment_pending', 'admin_review'].includes(contract.status);
    if (activeTab === 'active') return ['active', 'payment_completed'].includes(contract.status);
    if (activeTab === 'completed') return ['approved', 'rejected', 'expired'].includes(contract.status);
    return true;
  });

  const handlePayPremium = async (contract) => {
    try {

      window.location.href = `/customer/payments/premium/${contract._id}`;
    } catch (error) {
      console.error('Payment redirect failed:', error);
    }
  };

  const markNotificationAsRead = async (notificationId) => {
    try {
      await api.put(`/api/customers/notifications/${notificationId}/read`);
      setNotifications(prev => 
        prev.map(n => n._id === notificationId ? { ...n, read: true } : n)
      );
    } catch (error) {
      console.error('Failed to mark notification as read:', error);
    }
  };

  const handleValueResponse = async (contractId, response) => {
    try {
      await api.put(`/api/customers/contracts/${contractId}/respond-vehicle-value`, {
        response,
        customerResponse: response === 'accept' ? 'Customer accepted staff adjustment' : 'Customer disputed staff adjustment'
      });
      loadContracts();
      
      alert(response === 'accept' ? 'Vehicle value accepted successfully!' : 'Vehicle value dispute submitted. Staff will review.');
    } catch (error) {
      console.error('Failed to respond to vehicle value:', error);
      alert('Failed to submit response. Please try again.');
    }
  };
  const SimpleProgressTracker = ({ contract }) => {
    const progress = getSimpleProgress(contract);
    
    return (
      <div className="mb-4">
        <div className="flex items-center justify-between mb-2">
          <h4 className="text-sm font-medium text-gray-700">Progress</h4>
          <span className="text-xs text-gray-500">Step {progress.step} of {progress.total}</span>
        </div>
        
        <div className="w-full bg-gray-200 rounded-full h-2 mb-2">
          <div 
            className={`h-2 rounded-full transition-all duration-300 ${
              progress.color === 'green' ? 'bg-green-500' :
              progress.color === 'blue' ? 'bg-blue-500' :
              progress.color === 'yellow' ? 'bg-yellow-500' :
              'bg-gray-400'
            }`}
            style={{ width: `${(progress.step / progress.total) * 100}%` }}
          ></div>
        </div>
        
        <p className="text-sm text-gray-600">{progress.label}</p>
        
        {/* Action Required */}
        {contract.status === 'payment_pending' && contract.premiumAmount && (
          <div className="mt-3 p-3 bg-blue-50 border border-blue-200 rounded-lg">
            <div className="flex items-center">
              <FaInfoCircle className="text-blue-600 mr-2" />
              <div>
                <p className="text-sm font-medium text-blue-800">Payment Required</p>
                <p className="text-xs text-blue-600">
                  Pay {formatCurrency(contract.premiumAmount)} to activate your policy
                </p>
              </div>
            </div>
          </div>
        )}
        
        {/* Vehicle Value Confirmation */}
        {contract.vehicleValueConfirmation?.status === 'staff_adjusted' && (
          <div className="mt-3 p-3 bg-orange-50 border border-orange-200 rounded-lg">
            <div className="flex items-center justify-between">
              <div className="flex items-center">
                <FaExclamationTriangle className="text-orange-600 mr-2" />
                <div>
                  <p className="text-sm font-medium text-orange-800">Value Adjustment</p>
                  <p className="text-xs text-orange-600">
                    Staff adjusted your vehicle value - please review
                  </p>
                </div>
              </div>
              <div className="flex space-x-2">
                <button
                  onClick={() => handleValueResponse(contract._id, 'accept')}
                  className="bg-green-600 text-white px-2 py-1 rounded text-xs hover:bg-green-700"
                >
                  Accept
                </button>
                <button
                  onClick={() => handleValueResponse(contract._id, 'dispute')}
                  className="bg-red-600 text-white px-2 py-1 rounded text-xs hover:bg-red-700"
                >
                  Dispute
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  };
  const ContractCard = ({ contract }) => (
    <div className="bg-white rounded-lg shadow-sm border border-gray-200 hover:shadow-lg transition-all duration-300">
      <div className="p-6">
        <div className="flex justify-between items-start mb-4">
          <div className="flex items-center">
            <div className="w-10 h-10 bg-blue-50 text-blue-600 rounded-md flex items-center justify-center mr-3">
              <FaFileContract />
            </div>
            <div>
              <h3 className="font-semibold text-gray-900 text-lg">
                Contract #{contract.contractNumber || contract._id?.slice(-6)}
              </h3>
              <p className="text-sm text-gray-500">
                Applied: {new Date(contract.createdAt).toLocaleDateString()}
              </p>
            </div>
          </div>
          <div className="flex items-center space-x-2">
            {getStatusIcon(contract.status)}
            <span className={`ml-2 px-2 py-1 rounded-full text-xs font-semibold ${getStatusColor(contract.status)}`}>
              {contract.status.replace('_', ' ').toUpperCase()}
            </span>
          </div>
        </div>

        {/* Simple Progress Tracker */}
        <SimpleProgressTracker contract={contract} />

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
          <div>
            <p className="text-sm text-gray-600">Vehicle</p>
            <p className="font-medium text-gray-900">
              {contract.vehicleDetails?.make} {contract.vehicleDetails?.model} ({contract.vehicleDetails?.manufacturerYear || contract.vehicleDetails?.year})
            </p>
            <p className="text-xs text-gray-500">Plate: {contract.vehicleDetails?.plateNumber}</p>
          </div>
          <div>
            <p className="text-sm text-gray-600">Coverage</p>
            <p className="font-medium text-gray-900">{contract.coverageDetails?.type}</p>
            <p className="text-xs text-gray-500">
              {contract.coverageDetails?.startDate} - {contract.coverageDetails?.endDate}
            </p>
          </div>
        </div>

        {/* Premium Information */}
        {contract.premiumAmount && (
          <div className="bg-green-50 border border-green-200 rounded-lg p-4 mb-4">
            <div className="flex justify-between items-center">
              <div>
                <p className="text-sm text-green-700">Annual Premium Calculated</p>
                <p className="text-2xl font-bold text-green-800">{formatCurrency(contract.premiumAmount)}</p>
                <p className="text-xs text-green-600">
                  Calculated by: {contract.calculatedBy?.fullName || 'Staff'}
                </p>
              </div>
              {(contract.status === 'payment_pending' || contract.status === 'premium_calculated') && (
                <button
                  onClick={() => handlePayPremium(contract)}
                  className="bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 transition-colors flex items-center"
                >
                  <FaMoneyBillWave className="mr-2" />
                  Pay Now
                </button>
              )}
            </div>
          </div>
        )}

        {/* Vehicle Value Confirmation */}
        {contract.vehicleValueConfirmation?.status === 'staff_adjusted' && (
          <div className="bg-orange-50 border border-orange-200 rounded-lg p-4 mb-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center">
                <FaExclamationTriangle className="text-orange-600 mr-2" />
                <div>
                  <p className="text-sm font-medium text-orange-800">Vehicle Value Adjustment</p>
                  <p className="text-xs text-orange-600">
                    Staff adjusted your vehicle value from {formatCurrency(contract.vehicleValueConfirmation.customerEstimate)} 
                    to {formatCurrency(contract.vehicleValueConfirmation.staffAdjustment)}
                  </p>
                  {contract.vehicleValueConfirmation.staffNotes && (
                    <p className="text-xs text-orange-600 mt-1">
                      Reason: {contract.vehicleValueConfirmation.staffNotes}
                    </p>
                  )}
                </div>
              </div>
              <div className="flex space-x-2">
                <button
                  onClick={() => handleValueResponse(contract._id, 'accept')}
                  className="bg-green-600 text-white px-3 py-1 rounded text-xs hover:bg-green-700"
                >
                  Accept
                </button>
                <button
                  onClick={() => handleValueResponse(contract._id, 'dispute')}
                  className="bg-red-600 text-white px-3 py-1 rounded text-xs hover:bg-red-700"
                >
                  Dispute
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Pending Premium Calculation */}
        {!contract.premiumAmount && ['pending_review', 'draft', 'admin_review'].includes(contract.status) && (
          <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 mb-4">
            <div className="flex items-center">
              <FaClock className="text-yellow-600 mr-2" />
              <div>
                <p className="text-sm font-medium text-yellow-800">Premium Calculation Pending</p>
                <p className="text-xs text-yellow-600">
                  Our staff is reviewing your application and calculating your premium. You'll be notified once ready.
                </p>
              </div>
            </div>
          </div>
        )}

        <div className="flex justify-between items-center pt-4 border-t border-gray-100">
          <button
            onClick={() => {
              setSelectedContract(contract);
              setShowDetails(true);
            }}
            className="text-blue-600 hover:text-blue-800 flex items-center text-sm"
          >
            <FaEye className="mr-1" />
            View Details
          </button>
        </div>
      </div>
    </div>
  );

  const ContractDetailsModal = () => {
    if (!selectedContract) return null;

    return (
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
        <div className="bg-white rounded-xl shadow-2xl max-w-4xl w-full max-h-[90vh] overflow-y-auto">
          <div className="p-6 border-b border-gray-200">
            <div className="flex justify-between items-center">
              <div>
                <h2 className="text-2xl font-bold text-gray-900">Contract Details</h2>
                <p className="text-gray-600">Contract #{selectedContract.contractNumber || selectedContract._id?.slice(-6)}</p>
              </div>
              <button
                onClick={() => setShowDetails(false)}
                className="text-gray-400 hover:text-gray-600 text-2xl"
              >
                ×
              </button>
            </div>
          </div>

          <div className="p-6 space-y-6">
            {/* Status and Premium */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="bg-gray-50 p-4 rounded-lg">
                <h3 className="font-semibold text-gray-900 mb-3 flex items-center">
                  <FaShieldAlt className="mr-2 text-blue-600" />
                  Contract Status
                </h3>
                <div className="flex items-center mb-2">
                  {getStatusIcon(selectedContract.status)}
                  <span className={`ml-2 px-3 py-1 rounded-full text-sm font-medium ${getStatusColor(selectedContract.status)}`}>
                    {selectedContract.status}
                  </span>
                </div>
                <p className="text-sm text-gray-600">
                  Last updated: {new Date(selectedContract.updatedAt).toLocaleDateString()}
                </p>
              </div>

              {selectedContract.premiumAmount && (
                <div className="bg-green-50 p-4 rounded-lg">
                  <h3 className="font-semibold text-gray-900 mb-3 flex items-center">
                    <FaMoneyBillWave className="mr-2 text-green-600" />
                    Premium Details
                  </h3>
                  <p className="text-2xl font-bold text-green-800 mb-1">
                    {formatCurrency(selectedContract.premiumAmount)}
                  </p>
                  <p className="text-sm text-green-600">Annual Premium</p>
                  {selectedContract.calculatedBy && (
                    <p className="text-xs text-gray-500 mt-2">
                      Calculated by: {selectedContract.calculatedBy.fullName}
                    </p>
                  )}
                </div>
              )}
            </div>

            {/* Vehicle Information */}
            <div className="bg-gray-50 p-4 rounded-lg">
              <h3 className="font-semibold text-gray-900 mb-3 flex items-center">
                <FaCar className="mr-2 text-blue-600" />
                Vehicle Information
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <p className="text-sm text-gray-600">Make & Model</p>
                  <p className="font-medium text-gray-900">
                    {selectedContract.vehicleDetails?.make} {selectedContract.vehicleDetails?.model}
                  </p>
                </div>
                <div>
                  <p className="text-sm text-gray-600">Year</p>
                  <p className="font-medium text-gray-900">{selectedContract.vehicleDetails?.year}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-600">Plate Number</p>
                  <p className="font-medium text-gray-900">{selectedContract.vehicleDetails?.plateNumber}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-600">VIN</p>
                  <p className="font-medium text-gray-900">{selectedContract.vehicleDetails?.vin}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-600">Color</p>
                  <p className="font-medium text-gray-900">{selectedContract.vehicleDetails?.color}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-600">Body Type</p>
                  <p className="font-medium text-gray-900">{selectedContract.vehicleDetails?.bodyType}</p>
                </div>
              </div>
            </div>

            {/* Coverage Information */}
            <div className="bg-gray-50 p-4 rounded-lg">
              <h3 className="font-semibold text-gray-900 mb-3 flex items-center">
                <FaShieldAlt className="mr-2 text-blue-600" />
                Coverage Information
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <p className="text-sm text-gray-600">Coverage Type</p>
                  <p className="font-medium text-gray-900">{selectedContract.coverageDetails?.type}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-600">Coverage Period</p>
                  <p className="font-medium text-gray-900">
                    {selectedContract.coverageDetails?.startDate} - {selectedContract.coverageDetails?.endDate}
                  </p>
                </div>
                {selectedContract.coverageDetails?.deductible && (
                  <div>
                    <p className="text-sm text-gray-600">Deductible</p>
                    <p className="font-medium text-gray-900">{formatCurrency(selectedContract.coverageDetails.deductible)}</p>
                  </div>
                )}
                {selectedContract.coverageDetails?.coverageLimit && (
                  <div>
                    <p className="text-sm text-gray-600">Coverage Limit</p>
                    <p className="font-medium text-gray-900">{formatCurrency(selectedContract.coverageDetails.coverageLimit)}</p>
                  </div>
                )}
              </div>
            </div>

            {/* Owner Information */}
            <div className="bg-gray-50 p-4 rounded-lg">
              <h3 className="font-semibold text-gray-900 mb-3 flex items-center">
                <FaUser className="mr-2 text-blue-600" />
                Owner Information
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <p className="text-sm text-gray-600">Full Name</p>
                  <p className="font-medium text-gray-900">{selectedContract.ownerDetails?.fullName}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-600">Phone</p>
                  <p className="font-medium text-gray-900">{selectedContract.ownerDetails?.phone}</p>
                </div>
                {selectedContract.ownerDetails?.email && (
                  <div>
                    <p className="text-sm text-gray-600">Email</p>
                    <p className="font-medium text-gray-900">{selectedContract.ownerDetails.email}</p>
                  </div>
                )}
                {selectedContract.ownerDetails?.licenseNumber && (
                  <div>
                    <p className="text-sm text-gray-600">License Number</p>
                    <p className="font-medium text-gray-900">{selectedContract.ownerDetails.licenseNumber}</p>
                  </div>
                )}
              </div>
              {selectedContract.ownerDetails?.address && (
                <div className="mt-4">
                  <p className="text-sm text-gray-600">Address</p>
                  <p className="font-medium text-gray-900">{selectedContract.ownerDetails.address}</p>
                </div>
              )}
            </div>

            {/* Premium Breakdown */}
            {selectedContract.premiumBreakdown && (
              <div className="bg-blue-50 p-4 rounded-lg">
                <h3 className="font-semibold text-gray-900 mb-3 flex items-center">
                  <FaMoneyBillWave className="mr-2 text-blue-600" />
                  Premium Calculation Breakdown
                </h3>
                <pre className="text-xs bg-white p-3 rounded border overflow-auto max-h-40 text-gray-700">
                  {JSON.stringify(selectedContract.premiumBreakdown, null, 2)}
                </pre>
              </div>
            )}

            {/* Action Buttons */}
            <div className="flex justify-end space-x-4 pt-4 border-t border-gray-200">
              {(selectedContract.status === 'payment_pending' || selectedContract.status === 'premium_calculated') && (
                <button
                  onClick={() => handlePayPremium(selectedContract)}
                  className="bg-green-600 text-white px-6 py-2 rounded-lg hover:bg-green-700 transition-colors flex items-center"
                >
                  <FaMoneyBillWave className="mr-2" />
                  Pay Premium
                </button>
              )}
              {['active', 'payment_completed', 'paid'].includes(selectedContract.status) && (
                <button className="bg-blue-600 text-white px-6 py-2 rounded-lg hover:bg-blue-700 transition-colors flex items-center">
                  <FaDownload className="mr-2" />
                  Download Policy
                </button>
              )}
              <button
                onClick={() => setShowDetails(false)}
                className="border border-gray-300 text-gray-700 px-6 py-2 rounded-lg hover:bg-gray-50 transition-colors"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading your contracts...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="mb-8">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-start">
            <div className="md:col-span-2">
              <h1 className="text-3xl font-extrabold text-gray-900">My Insurance Contracts</h1>
              <p className="text-gray-600 mt-2">Track your insurance applications and policies</p>
            </div>

            <div className="flex flex-col items-start md:items-end">
              <button
                onClick={() => window.location.href = '/customer/contracts/create'}
                className="bg-blue-600 text-white px-5 py-3 rounded-lg hover:bg-blue-700 transition-colors flex items-center shadow-sm"
              >
                <FaFileContract className="mr-2" />
                Apply for New Contract
              </button>
            </div>
          </div>
        </div>

        {/* Tabs */}
        <div className="mb-6">
          <nav className="flex space-x-3">
            {[
              { id: 'all', label: 'All Contracts', count: contracts.length },
              { id: 'pending', label: 'Pending', count: contracts.filter(c => ['pending_review', 'draft', 'premium_calculated', 'payment_pending', 'admin_review'].includes(c.status)).length },
              { id: 'active', label: 'Active', count: contracts.filter(c => ['active', 'payment_completed', 'paid'].includes(c.status)).length },
              { id: 'completed', label: 'Completed', count: contracts.filter(c => ['approved', 'rejected', 'expired'].includes(c.status)).length }
            ].map(tab => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`py-2 px-4 rounded-full text-sm font-medium transition-colors ${
                  activeTab === tab.id
                    ? 'bg-blue-50 text-blue-600 border border-blue-100'
                    : 'bg-white text-gray-600 hover:bg-gray-50'
                }`}
              >
                {tab.label} <span className="ml-2 text-xs text-gray-400">({tab.count})</span>
              </button>
            ))}
          </nav>
        </div>

        {/* Contracts Grid */}
        {filteredContracts.length > 0 ? (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {filteredContracts.map(contract => (
              <ContractCard key={contract._id} contract={contract} />
            ))}
          </div>
        ) : (
          <div className="text-center py-12">
            <FaFileContract className="mx-auto h-12 w-12 text-gray-400 mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">No contracts found</h3>
            <p className="text-gray-600 mb-6">
              {activeTab === 'all' 
                ? "You haven't applied for any insurance contracts yet."
                : `No ${activeTab} contracts found.`
              }
            </p>
            <button
              onClick={() => window.location.href = '/customer/contracts/create'}
              className="bg-blue-600 text-white px-6 py-3 rounded-lg hover:bg-blue-700 transition-colors flex items-center mx-auto"
            >
              <FaFileContract className="mr-2" />
              Apply for Insurance
            </button>
          </div>
        )}

        {/* Contract Details Modal */}
        {showDetails && <ContractDetailsModal />}
      </div>
    </div>
  );
};

export default MyContracts;
