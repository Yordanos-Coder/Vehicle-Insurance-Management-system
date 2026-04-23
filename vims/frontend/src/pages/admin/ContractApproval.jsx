import React, { useState, useEffect } from 'react';
import { 
  FaFileContract, 
  FaUser, 
  FaCar, 
  FaShieldAlt,
  FaCheck,
  FaTimes,
  FaEye,
  FaSearch,
  FaFilter,
  FaMoneyBillWave,
  FaClock,
  FaExclamationTriangle
} from 'react-icons/fa';
import api from '../../api';
import { formatCurrency } from '../../utils/currency';

const ContractApproval = ({ user }) => {
  const [contracts, setContracts] = useState([]);
  const [loading, setLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [selectedContract, setSelectedContract] = useState(null);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [showApprovalModal, setShowApprovalModal] = useState(false);
  const [docModalUrl, setDocModalUrl] = useState(null);
  const [showDocModal, setShowDocModal] = useState(false);
  const [approvalForm, setApprovalForm] = useState({
    decision: '',
    notes: '',
    conditions: ''
  });

  useEffect(() => {
    loadContracts();
  }, [statusFilter]);

  const loadContracts = async () => {
    setLoading(true);
    try {
      const params = {
        page: 1,
        limit: 100
      };
      
      if (statusFilter && statusFilter !== 'all') {
        params.status = statusFilter;
      }
      
      console.log('🔍 Loading contracts with params:', params);
      const response = await api.get('/admin/contracts', { params });
      
      console.log('✅ Contracts response:', response.data);
      
      // Handle both response formats
      const contractsData = response.data?.data || response.data?.contracts || [];
      setContracts(Array.isArray(contractsData) ? contractsData : []);
      
      console.log(`📋 Loaded ${contractsData.length} contracts`);
    } catch (error) {
      console.error('❌ Failed to load contracts:', error);
      console.error('Error details:', error.response?.data);
      setContracts([]);
    } finally {
      setLoading(false);
    }
  };

  const handleViewDetails = (contract) => {
    setSelectedContract(contract);
    setShowDetailModal(true);
  };

  const handleApprovalAction = (contract, decision) => {
    setSelectedContract(contract);
    setApprovalForm({
      decision,
      notes: '',
      conditions: ''
    });
    setShowApprovalModal(true);
  };

  const submitApproval = async () => {
    if (!approvalForm.decision) {
      alert('Please select an approval decision');
      return;
    }

    if (approvalForm.decision === 'rejected' && !approvalForm.notes.trim()) {
      alert('Please provide rejection reason');
      return;
    }

    setLoading(true);
    try {
      const response = await api.put(`/admin/contracts/${selectedContract._id}/approve`, {
        decision: approvalForm.decision,
        notes: approvalForm.notes,
        conditions: approvalForm.conditions,
        approvedBy: user._id
      });

      if (response.data.success) {
        alert(`Contract ${approvalForm.decision} successfully!`);
        setShowApprovalModal(false);
        loadContracts();
      }
    } catch (error) {
      console.error('Failed to process approval:', error);
      alert('Failed to process approval. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const getStatusBadge = (status) => {
    const statusConfig = {
      'payment_completed': { color: 'bg-blue-100 text-blue-800', text: 'Awaiting Approval' },
      'admin_review': { color: 'bg-yellow-100 text-yellow-800', text: 'Under Review' },
      'approved': { color: 'bg-green-100 text-green-800', text: 'Approved' },
      'rejected': { color: 'bg-red-100 text-red-800', text: 'Rejected' }
    };
    
    const config = statusConfig[status] || { color: 'bg-gray-100 text-gray-800', text: status };
    return (
      <span className={`px-2 py-1 text-xs rounded-full ${config.color}`}>
        {config.text}
      </span>
    );
  };

  const getPriorityLevel = (contract) => {
    // Get premium from multiple possible locations
    const premiumAmount = contract.premiumAmount || 
                         contract.coverageDetails?.premium || 
                         contract.premium || 
                         0;
    const daysSincePayment = Math.floor((new Date() - new Date(contract.paymentDate || contract.createdAt)) / (1000 * 60 * 60 * 24));
    
    if (premiumAmount > 100000 || daysSincePayment > 2) {
      return { level: 'high', color: 'text-red-600', icon: FaExclamationTriangle };
    } else if (premiumAmount > 50000 || daysSincePayment > 1) {
      return { level: 'medium', color: 'text-yellow-600', icon: FaClock };
    }
    return { level: 'normal', color: 'text-green-600', icon: FaCheck };
  };
  
  // Helper function to get premium amount from contract
  const getPremiumAmount = (contract) => {
    return contract.premiumAmount || 
           contract.coverageDetails?.premium || 
           contract.premium || 
           0;
  };

  const resolveDocUrl = (doc) => {
    if (!doc) return null;
    let url = null;
    if (typeof doc === 'string') url = doc;
    else url = doc.url || doc.path || doc.file || doc.filename || doc.name;
    if (!url) return null;
    if (String(url).startsWith('http')) return url;
    return window.location.origin + (String(url).startsWith('/') ? String(url) : '/' + String(url));
  };

  const filteredContracts = contracts.filter(contract => {
    const matchesSearch = 
      contract.ownerDetails?.fullName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      contract.vehicleDetails?.plateNumber?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      contract.contractNumber?.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesStatus = statusFilter === 'all' || contract.status === statusFilter;
    
    return matchesSearch && matchesStatus;
  });

  const renderContractDetailModal = () => (
    showDetailModal && selectedContract && (
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
        <div className="bg-white rounded-lg p-6 w-full max-w-4xl mx-auto max-h-screen overflow-y-auto">
          <div className="flex justify-between items-center mb-6">
            <h3 className="text-xl font-semibold text-gray-900">Contract Details</h3>
            <button
              onClick={() => setShowDetailModal(false)}
              className="text-gray-400 hover:text-gray-600 p-1"
            >
              ✕
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Contract Information */}
            <div className="space-y-4">
              <div className="bg-gray-50 p-4 rounded-lg">
                <h4 className="font-semibold text-gray-900 mb-3 flex items-center">
                  <FaFileContract className="mr-2 text-blue-600" />
                  Contract Information
                </h4>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-gray-600">Contract Number:</span>
                    <span className="font-medium">{selectedContract.contractNumber}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Status:</span>
                    {getStatusBadge(selectedContract.status)}
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Submission Date:</span>
                    <span>{new Date(selectedContract.createdAt).toLocaleDateString()}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Payment Date:</span>
                    <span>{selectedContract.paymentDate ? new Date(selectedContract.paymentDate).toLocaleDateString() : 'N/A'}</span>
                  </div>
                </div>
              </div>

              {/* Customer Information */}
              <div className="bg-gray-50 p-4 rounded-lg">
                <h4 className="font-semibold text-gray-900 mb-3 flex items-center">
                  <FaUser className="mr-2 text-blue-600" />
                  Customer Information
                </h4>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-gray-600">Full Name:</span>
                    <span className="font-medium">{selectedContract.ownerDetails?.fullName}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Email:</span>
                    <span>{selectedContract.ownerDetails?.email}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Phone:</span>
                    <span>{selectedContract.ownerDetails?.phone}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Address:</span>
                    <span className="text-right">{selectedContract.ownerDetails?.address}</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Vehicle & Coverage Information */}
            <div className="space-y-4">
              {/* Vehicle Information */}
              <div className="bg-gray-50 p-4 rounded-lg">
                <h4 className="font-semibold text-gray-900 mb-3 flex items-center">
                  <FaCar className="mr-2 text-blue-600" />
                  Vehicle Information
                </h4>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-gray-600">Make & Model:</span>
                    <span className="font-medium">{selectedContract.vehicleDetails?.make} {selectedContract.vehicleDetails?.model}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Year:</span>
                    <span>{selectedContract.vehicleDetails?.year}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Plate Number:</span>
                    <span className="font-medium">{selectedContract.vehicleDetails?.plateNumber}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">VIN:</span>
                    <span className="font-mono text-xs">{selectedContract.vehicleDetails?.vin}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Color:</span>
                    <span>{selectedContract.vehicleDetails?.color}</span>
                  </div>
                </div>
              </div>

              {/* Coverage & Premium Information */}
              <div className="bg-gray-50 p-4 rounded-lg">
                <h4 className="font-semibold text-gray-900 mb-3 flex items-center">
                  <FaShieldAlt className="mr-2 text-blue-600" />
                  Coverage & Premium
                </h4>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-gray-600">Coverage Type:</span>
                    <span className="font-medium capitalize">{selectedContract.coverageDetails?.type}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Vehicle Value:</span>
                    <span className="font-medium">{formatCurrency(selectedContract.coverageDetails?.estimatedValue || 0)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Premium Amount:</span>
                    <span className="font-bold text-lg text-green-600">{formatCurrency(getPremiumAmount(selectedContract))}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Coverage Period:</span>
                    <span>{selectedContract.coverageDetails?.startDate} to {selectedContract.coverageDetails?.endDate}</span>
                  </div>
                </div>
              </div>

              {/* Payment Information */}
              {selectedContract.paymentDetails && (
                <div className="bg-green-50 p-4 rounded-lg border border-green-200">
                  <h4 className="font-semibold text-gray-900 mb-3 flex items-center">
                    <FaMoneyBillWave className="mr-2 text-green-600" />
                    Payment Information
                  </h4>
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span className="text-gray-600">Payment Status:</span>
                      <span className="font-medium text-green-600">Completed</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Payment Method:</span>
                      <span>{selectedContract.paymentMethod || 'Chapa'}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Transaction ID:</span>
                      <span className="font-mono text-xs">{selectedContract.paymentReference || 'N/A'}</span>
                    </div>
                  </div>
                </div>
              )}

              {/* Documents Section */}
              <div className="bg-white p-4 rounded-lg border border-gray-100">
                <h4 className="font-semibold text-gray-900 mb-3 flex items-center">
                  <FaFileContract className="mr-2 text-blue-600" />
                  Uploaded Documents
                </h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <span className="text-sm text-gray-600 block mb-2">Purchase Receipt</span>
                    {selectedContract.documents?.purchaseReceipt ? (
                      (() => {
                        const doc = selectedContract.documents.purchaseReceipt;
                        const url = resolveDocUrl(doc);
                        const isImage = url && /\.(jpg|jpeg|png|gif|webp|bmp)(\?.*)?$/i.test(url);
                        return (
                          <div className="flex items-center space-x-3">
                            {isImage && url ? (
                              <img src={url} alt="purchase" className="w-56 h-40 object-cover rounded border cursor-pointer" onClick={() => { setDocModalUrl(url); setShowDocModal(true); }} onError={(e)=>{e.target.style.display='none'}} />
                            ) : (
                              <div className="text-sm text-gray-500">{url ? (<a href={url} onClick={(e)=>{e.preventDefault(); setDocModalUrl(url); setShowDocModal(true);}} className="text-blue-600 underline">Open Document</a>) : 'Not available'}</div>
                            )}
                          </div>
                        );
                      })()
                    ) : (
                      <div className="text-sm text-red-600">Not uploaded</div>
                    )}
                  </div>

                  <div>
                    <span className="text-sm text-gray-600 block mb-2">Ownership Certificate</span>
                    {selectedContract.documents?.ownershipCertificate ? (
                      (() => {
                        const doc = selectedContract.documents.ownershipCertificate;
                        const url = resolveDocUrl(doc);
                        const isImage = url && /\.(jpg|jpeg|png|gif|webp|bmp)(\?.*)?$/i.test(url);
                        return (
                          <div className="flex items-center space-x-3">
                            {isImage && url ? (
                              <img src={url} alt="ownership" className="w-56 h-40 object-cover rounded border cursor-pointer" onClick={() => { setDocModalUrl(url); setShowDocModal(true); }} onError={(e)=>{e.target.style.display='none'}} />
                            ) : (
                              <div className="text-sm text-gray-500">{url ? (<a href={url} onClick={(e)=>{e.preventDefault(); setDocModalUrl(url); setShowDocModal(true);}} className="text-blue-600 underline">Open Document</a>) : 'Not available'}</div>
                            )}
                          </div>
                        );
                      })()
                    ) : (
                      <div className="text-sm text-red-600">Not uploaded</div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex justify-end space-x-3 mt-6 pt-4 border-t">
            <button
              onClick={() => setShowDetailModal(false)}
              className="px-4 py-2 border border-gray-300 rounded text-gray-700 hover:bg-gray-50"
            >
              Close
            </button>
            {selectedContract.status === 'payment_completed' && (
              <>
                <button
                  onClick={() => handleApprovalAction(selectedContract, 'rejected')}
                  className="px-4 py-2 bg-red-600 text-white rounded hover:bg-red-700 flex items-center"
                >
                  <FaTimes className="mr-2" />
                  Reject
                </button>
                <button
                  onClick={() => handleApprovalAction(selectedContract, 'approved')}
                  className="px-4 py-2 bg-green-600 text-white rounded hover:bg-green-700 flex items-center"
                >
                  <FaCheck className="mr-2" />
                  Approve
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    )
  );

  const renderApprovalModal = () => (
    showApprovalModal && selectedContract && (
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
        <div className="bg-white rounded-lg p-6 w-full max-w-md mx-auto">
          <div className="flex justify-between items-center mb-4">
            <h3 className="text-lg font-semibold text-gray-900">
              {approvalForm.decision === 'approved' ? 'Approve Contract' : 'Reject Contract'}
            </h3>
            <button
              onClick={() => setShowApprovalModal(false)}
              className="text-gray-400 hover:text-gray-600 p-1"
            >
              ✕
            </button>
          </div>

          <div className="mb-4 p-3 bg-gray-50 rounded">
            <p className="text-sm text-gray-600">Contract: {selectedContract.contractNumber}</p>
            <p className="text-sm text-gray-600">Customer: {selectedContract.ownerDetails?.fullName}</p>
            <p className="text-sm text-gray-600">Premium: {formatCurrency(getPremiumAmount(selectedContract))}</p>
          </div>

          <div className="space-y-4">
            {approvalForm.decision === 'rejected' && (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Rejection Reason *
                </label>
                <textarea
                  value={approvalForm.notes}
                  onChange={(e) => setApprovalForm(prev => ({ ...prev, notes: e.target.value }))}
                  className="w-full p-3 border border-gray-300 rounded focus:ring-2 focus:ring-red-500"
                  rows="3"
                  placeholder="Please provide detailed reason for rejection..."
                  required
                />
              </div>
            )}

            {approvalForm.decision === 'approved' && (
              <>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Approval Notes (Optional)
                  </label>
                  <textarea
                    value={approvalForm.notes}
                    onChange={(e) => setApprovalForm(prev => ({ ...prev, notes: e.target.value }))}
                    className="w-full p-3 border border-gray-300 rounded focus:ring-2 focus:ring-green-500"
                    rows="2"
                    placeholder="Any additional notes or comments..."
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Special Conditions (Optional)
                  </label>
                  <textarea
                    value={approvalForm.conditions}
                    onChange={(e) => setApprovalForm(prev => ({ ...prev, conditions: e.target.value }))}
                    className="w-full p-3 border border-gray-300 rounded focus:ring-2 focus:ring-green-500"
                    rows="2"
                    placeholder="Any special conditions or requirements..."
                  />
                </div>
              </>
            )}
          </div>

          <div className="flex justify-end space-x-3 mt-6">
            <button
              onClick={() => setShowApprovalModal(false)}
              className="px-4 py-2 border border-gray-300 rounded text-gray-700 hover:bg-gray-50"
            >
              Cancel
            </button>
            <button
              onClick={submitApproval}
              disabled={loading}
              className={`px-4 py-2 text-white rounded hover:opacity-90 disabled:opacity-50 flex items-center ${
                approvalForm.decision === 'approved' ? 'bg-green-600' : 'bg-red-600'
              }`}
            >
              {loading ? (
                <>
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                  Processing...
                </>
              ) : (
                <>
                  {approvalForm.decision === 'approved' ? <FaCheck className="mr-2" /> : <FaTimes className="mr-2" />}
                  {approvalForm.decision === 'approved' ? 'Approve Contract' : 'Reject Contract'}
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    )
  );

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-8">
        
        {/* Header */}
        <div className="mb-6 sm:mb-8">
          <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 mb-2">Contract Approval</h1>
          <p className="text-sm sm:text-base text-gray-600">Review and approve paid insurance contracts</p>
        </div>

        {/* Filters and Search */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 mb-6">
          <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center space-y-4 sm:space-y-0">
            <div className="flex flex-col sm:flex-row space-y-2 sm:space-y-0 sm:space-x-4">
              <div className="relative">
                <FaSearch className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
                <input
                  type="text"
                  placeholder="Search contracts..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                />
              </div>
              
              <div className="relative">
                <FaFilter className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="pl-10 pr-8 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                >
                  <option value="all">All Status</option>
                  <option value="payment_completed">Awaiting Approval</option>
                  <option value="admin_review">Under Review</option>
                  <option value="approved">Approved</option>
                  <option value="rejected">Rejected</option>
                </select>
              </div>
            </div>

            <div className="flex items-center space-x-2">
              <span className="px-3 py-1 bg-blue-100 text-blue-800 rounded-full text-sm font-medium">
                {filteredContracts.length} Contracts
              </span>
            </div>
          </div>
        </div>

        {/* Contracts Table */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          {/* Desktop Table View */}
          <div className="hidden lg:block overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Contract #</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Customer</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Vehicle</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Premium</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Payment Date</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Actions</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {filteredContracts.map((contract) => {
                  return (
                    <tr key={contract._id} className="hover:bg-gray-50">
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                        {contract.contractNumber || contract._id?.slice(-6)}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                        {contract.contractNumber || contract._id?.slice(-6)}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm font-medium text-gray-900">
                          {contract.ownerDetails?.fullName}
                        </div>
                        <div className="text-sm text-gray-500">
                          {contract.ownerDetails?.email}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm font-medium text-gray-900">
                          {contract.vehicleDetails?.make} {contract.vehicleDetails?.model}
                        </div>
                        <div className="text-sm text-gray-500">
                          {contract.vehicleDetails?.plateNumber}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                        {formatCurrency(getPremiumAmount(contract))}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {contract.paymentDate ? new Date(contract.paymentDate).toLocaleDateString() : 'N/A'}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        {getStatusBadge(contract.status)}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                        <div className="flex space-x-2">
                          <button
                            onClick={() => handleViewDetails(contract)}
                            className="text-blue-600 hover:text-blue-900 p-1"
                          >
                            <FaEye />
                          </button>
                          {contract.status === 'payment_completed' && (
                            <>
                              <button
                                onClick={() => handleApprovalAction(contract, 'rejected')}
                                className="text-red-600 hover:text-red-900 p-1"
                              >
                                <FaTimes />
                              </button>
                              <button
                                onClick={() => handleApprovalAction(contract, 'approved')}
                                className="text-green-600 hover:text-green-900 p-1"
                              >
                                <FaCheck />
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Mobile Card View */}
          <div className="lg:hidden space-y-4">
            {filteredContracts.map((contract) => {
              return (
                <div key={contract._id} className="bg-white border border-gray-200 rounded-lg p-4 shadow-sm">
                  <div className="flex justify-between items-start mb-3">
                    <div className="flex items-center space-x-2">                    
                      <h3 className="text-sm font-medium text-gray-900">
                        Contract #{contract.contractNumber || contract._id?.slice(-6)}
                      </h3>
                    </div>
                    {getStatusBadge(contract.status)}
                  </div>

                  <div className="space-y-2 mb-3">
                    <div className="flex justify-between">
                      <span className="text-xs text-gray-500">Customer:</span>
                      <span className="text-xs font-medium text-gray-900">
                        {contract.ownerDetails?.fullName}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-xs text-gray-500">Vehicle:</span>
                      <span className="text-xs text-gray-700">
                        {contract.vehicleDetails?.make} {contract.vehicleDetails?.model}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-xs text-gray-500">Premium:</span>
                      <span className="text-xs font-medium text-gray-900">
                        {formatCurrency(getPremiumAmount(contract))}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-xs text-gray-500">Payment Date:</span>
                      <span className="text-xs text-gray-700">
                        {contract.paymentDate ? new Date(contract.paymentDate).toLocaleDateString() : 'N/A'}
                      </span>
                    </div>
                  </div>

                  <div className="flex justify-end space-x-2">
                    <button
                      onClick={() => handleViewDetails(contract)}
                      className="text-blue-600 hover:text-blue-900 p-1"
                    >
                      <FaEye />
                    </button>
                    {contract.status === 'payment_completed' && (
                      <>
                        <button
                          onClick={() => handleApprovalAction(contract, 'rejected')}
                          className="text-red-600 hover:text-red-900 p-1"
                        >
                          <FaTimes />
                        </button>
                        <button
                          onClick={() => handleApprovalAction(contract, 'approved')}
                          className="text-green-600 hover:text-green-900 p-1"
                        >
                          <FaCheck />
                        </button>
                      </>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {filteredContracts.length === 0 && (
            <div className="text-center py-8">
              <FaFileContract className="mx-auto h-12 w-12 text-gray-400 mb-4" />
              <p className="text-gray-600">No contracts found</p>
              <p className="text-gray-500 text-sm mt-1">Contracts awaiting approval will appear here</p>
            </div>
          )}
        </div>

        {/* Modals */}
        {renderContractDetailModal()}
        {renderApprovalModal()}
        {/* Document Viewer Modal */}
        {showDocModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center">
            <div className="fixed inset-0 bg-black bg-opacity-60" onClick={() => { setShowDocModal(false); setDocModalUrl(null); }} />
            <div className="relative z-10 max-w-[90vw] max-h-[90vh] p-4">
              <div className="bg-white rounded-lg overflow-hidden shadow-xl">
                <div className="flex justify-end p-2">
                  <button onClick={() => { setShowDocModal(false); setDocModalUrl(null); }} className="text-gray-700 hover:text-gray-900 px-3 py-1">Close</button>
                </div>
                <div className="p-4">
                  {docModalUrl && /\.(jpg|jpeg|png|gif|webp|bmp)(\?.*)?$/i.test(docModalUrl) ? (
                    <img src={docModalUrl} alt="document" className="max-w-full max-h-[80vh] object-contain mx-auto" />
                  ) : (
                    <iframe src={docModalUrl} title="document-viewer" className="w-full h-[80vh]" />
                  )}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default ContractApproval;
