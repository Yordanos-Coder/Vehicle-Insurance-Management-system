import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  FaShieldAlt,
  FaDownload,
  FaEye,
  FaCalendarAlt,
  FaFileAlt,
  FaCheckCircle,
  FaExclamationTriangle,
  FaClock,
  FaTimesCircle,
  FaSearch,
  FaFilter,
  FaSort,
  FaInfoCircle,
  FaPhone,
  FaEnvelope,
  FaPrint
} from 'react-icons/fa';
import api from '../../api';

const MyPolicies = ({ user }) => {
  const navigate = useNavigate();
  const [policies, setPolicies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');
  const [sortBy, setSortBy] = useState('newest');
  const [selectedPolicy, setSelectedPolicy] = useState(null);
  const [showPolicyModal, setShowPolicyModal] = useState(false);

  useEffect(() => {
    fetchPolicies();
  }, []);

  const fetchPolicies = async () => {
    try {
      setLoading(true);
      const response = await api.get('/customers/policies/generated');
      setPolicies(response.data.data || []);
    } catch (error) {
      console.error('Error fetching policies:', error);

      setPolicies([
        {
          _id: '1',
          policyNumber: 'POL-2024-000001',
          status: 'active',
          validityPeriod: {
            startDate: '2024-01-01',
            endDate: '2024-12-31',
            issuedDate: '2024-01-01'
          },
          vehicleDetails: {
            make: 'Toyota',
            model: 'Camry',
            year: 2022,
            plateNumber: 'AA-123456',
            estimatedValue: 1500000
          },
          coverageDetails: {
            type: 'comprehensive',
            limits: {
              bodilyInjury: 3000000,
              propertyDamage: 1500000
            }
          },
          premiumDetails: {
            totalPremium: 45000,
            nextPaymentDue: '2024-12-31'
          },
          documents: {
            policyDocument: { filename: 'policy-POL-2024-000001.pdf' },
            certificate: { filename: 'certificate-POL-2024-000001.pdf' },
            schedule: { filename: 'schedule-POL-2024-000001.pdf' }
          }
        }
      ]);
    } finally {
      setLoading(false);
    }
  };

  const getStatusColor = (status) => {
    const colors = {
      active: 'bg-green-100 text-green-800 border-green-200',
      expired: 'bg-red-100 text-red-800 border-red-200',
      cancelled: 'bg-gray-100 text-gray-800 border-gray-200',
      suspended: 'bg-yellow-100 text-yellow-800 border-yellow-200',
      pending_renewal: 'bg-blue-100 text-blue-800 border-blue-200'
    };
    return colors[status] || colors.active;
  };

  const getStatusIcon = (status) => {
    const icons = {
      active: <FaCheckCircle className="w-4 h-4" />,
      expired: <FaTimesCircle className="w-4 h-4" />,
      cancelled: <FaTimesCircle className="w-4 h-4" />,
      suspended: <FaExclamationTriangle className="w-4 h-4" />,
      pending_renewal: <FaClock className="w-4 h-4" />
    };
    return icons[status] || icons.active;
  };

  const getDaysUntilExpiry = (endDate) => {
    const today = new Date();
    const expiry = new Date(endDate);
    const diffTime = expiry - today;
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return diffDays;
  };

  const handleDownload = async (policy, documentType) => {
    try {
      const response = await api.get(
        `/api/customers/policies/${policy._id}/download/${documentType}`,
        { responseType: 'blob' }
      );
      
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', policy.documents[documentType]?.filename || `${documentType}.pdf`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (error) {
      console.error('Error downloading document:', error);
      alert('Failed to download document. Please try again.');
    }
  };

  const handleViewPolicy = (policy) => {
    setSelectedPolicy(policy);
    setShowPolicyModal(true);
  };

  const filteredAndSortedPolicies = policies
    .filter(policy => {
      const matchesSearch = policy.policyNumber.toLowerCase().includes(searchTerm.toLowerCase()) ||
                           policy.vehicleDetails.make.toLowerCase().includes(searchTerm.toLowerCase()) ||
                           policy.vehicleDetails.model.toLowerCase().includes(searchTerm.toLowerCase()) ||
                           policy.vehicleDetails.plateNumber.toLowerCase().includes(searchTerm.toLowerCase());
      
      const matchesFilter = filterStatus === 'all' || policy.status === filterStatus;
      
      return matchesSearch && matchesFilter;
    })
    .sort((a, b) => {
      switch (sortBy) {
        case 'newest':
          return new Date(b.validityPeriod.issuedDate) - new Date(a.validityPeriod.issuedDate);
        case 'oldest':
          return new Date(a.validityPeriod.issuedDate) - new Date(b.validityPeriod.issuedDate);
        case 'expiry':
          return new Date(a.validityPeriod.endDate) - new Date(b.validityPeriod.endDate);
        case 'premium':
          return b.premiumDetails.totalPremium - a.premiumDetails.totalPremium;
        default:
          return 0;
      }
    });

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="text-gray-600 mt-4">Loading your policies...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        
        {/* Header */}
        <div className="mb-8">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h1 className="text-3xl font-bold text-gray-900 flex items-center">
                <FaShieldAlt className="text-blue-600 mr-3" />
                My Insurance Policies
              </h1>
              <p className="text-gray-600 mt-2">
                View, download, and manage your active insurance policies
              </p>
            </div>
            <div className="mt-4 sm:mt-0">
              <button
                onClick={() => navigate('/customer/contracts/create')}
                className="bg-blue-600 text-white px-6 py-3 rounded-lg hover:bg-blue-700 transition-colors font-medium flex items-center"
              >
                <FaShieldAlt className="mr-2" />
                Apply for New Policy
              </button>
            </div>
          </div>
        </div>

        {/* Filters and Search */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 mb-8">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            
            {/* Search */}
            <div className="relative">
              <FaSearch className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                placeholder="Search policies..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>

            {/* Status Filter */}
            <div className="relative">
              <FaFilter className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
              <select
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent appearance-none"
              >
                <option value="all">All Status</option>
                <option value="active">Active</option>
                <option value="expired">Expired</option>
                <option value="cancelled">Cancelled</option>
                <option value="suspended">Suspended</option>
                <option value="pending_renewal">Pending Renewal</option>
              </select>
            </div>

            {/* Sort */}
            <div className="relative">
              <FaSort className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent appearance-none"
              >
                <option value="newest">Newest First</option>
                <option value="oldest">Oldest First</option>
                <option value="expiry">Expiry Date</option>
                <option value="premium">Premium Amount</option>
              </select>
            </div>

            {/* Results Count */}
            <div className="flex items-center justify-center bg-gray-50 rounded-lg px-4 py-2">
              <span className="text-sm text-gray-600">
                {filteredAndSortedPolicies.length} {filteredAndSortedPolicies.length === 1 ? 'policy' : 'policies'} found
              </span>
            </div>
          </div>
        </div>

        {/* Policies Grid */}
        {filteredAndSortedPolicies.length > 0 ? (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {filteredAndSortedPolicies.map((policy) => {
              const daysUntilExpiry = getDaysUntilExpiry(policy.validityPeriod.endDate);
              const isExpiringSoon = daysUntilExpiry <= 30 && daysUntilExpiry > 0;
              
              return (
                <div key={policy._id} className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden hover:shadow-md transition-shadow duration-200">
                  
                  {/* Policy Header */}
                  <div className="p-6 border-b border-gray-100">
                    <div className="flex items-start justify-between">
                      <div>
                        <h3 className="text-lg font-semibold text-gray-900 flex items-center">
                          <FaShieldAlt className="text-blue-600 mr-2" />
                          {policy.policyNumber}
                        </h3>
                        <p className="text-sm text-gray-600 mt-1">
                          {policy.vehicleDetails.year} {policy.vehicleDetails.make} {policy.vehicleDetails.model}
                        </p>
                      </div>
                      <div className={`px-3 py-1 rounded-full text-xs font-medium border flex items-center ${getStatusColor(policy.status)}`}>
                        {getStatusIcon(policy.status)}
                        <span className="ml-1 capitalize">{policy.status.replace('_', ' ')}</span>
                      </div>
                    </div>
                  </div>

                  {/* Policy Details */}
                  <div className="p-6">
                    <div className="grid grid-cols-2 gap-4 mb-4">
                      <div>
                        <p className="text-xs text-gray-500 uppercase tracking-wide">Coverage Type</p>
                        <p className="text-sm font-medium text-gray-900 capitalize">{policy.coverageDetails.type}</p>
                      </div>
                      <div>
                        <p className="text-xs text-gray-500 uppercase tracking-wide">Plate Number</p>
                        <p className="text-sm font-medium text-gray-900">{policy.vehicleDetails.plateNumber}</p>
                      </div>
                      <div>
                        <p className="text-xs text-gray-500 uppercase tracking-wide">Premium</p>
                        <p className="text-sm font-medium text-gray-900">{policy.premiumDetails.totalPremium.toLocaleString()} ETB</p>
                      </div>
                      <div>
                        <p className="text-xs text-gray-500 uppercase tracking-wide">Vehicle Value</p>
                        <p className="text-sm font-medium text-gray-900">{policy.vehicleDetails.estimatedValue.toLocaleString()} ETB</p>
                      </div>
                    </div>

                    {/* Validity Period */}
                    <div className="bg-gray-50 rounded-lg p-4 mb-4">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="text-xs text-gray-500 uppercase tracking-wide">Valid Period</p>
                          <p className="text-sm font-medium text-gray-900">
                            {new Date(policy.validityPeriod.startDate).toLocaleDateString()} - {new Date(policy.validityPeriod.endDate).toLocaleDateString()}
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="text-xs text-gray-500 uppercase tracking-wide">
                            {daysUntilExpiry > 0 ? 'Days Remaining' : 'Expired'}
                          </p>
                          <p className={`text-sm font-medium ${
                            daysUntilExpiry <= 0 ? 'text-red-600' : 
                            isExpiringSoon ? 'text-yellow-600' : 'text-green-600'
                          }`}>
                            {daysUntilExpiry > 0 ? `${daysUntilExpiry} days` : 'Expired'}
                          </p>
                        </div>
                      </div>
                      
                      {isExpiringSoon && (
                        <div className="mt-3 p-3 bg-yellow-50 border border-yellow-200 rounded-lg">
                          <div className="flex items-center">
                            <FaExclamationTriangle className="text-yellow-600 mr-2" />
                            <p className="text-sm text-yellow-800">
                              Policy expires soon! Consider renewing to maintain coverage.
                            </p>
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Coverage Limits */}
                    <div className="mb-4">
                      <p className="text-xs text-gray-500 uppercase tracking-wide mb-2">Coverage Limits</p>
                      <div className="grid grid-cols-2 gap-2 text-sm">
                        <div className="flex justify-between">
                          <span className="text-gray-600">Bodily Injury:</span>
                          <span className="font-medium">{policy.coverageDetails.limits.bodilyInjury.toLocaleString()} ETB</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-gray-600">Property Damage:</span>
                          <span className="font-medium">{policy.coverageDetails.limits.propertyDamage.toLocaleString()} ETB</span>
                        </div>
                      </div>
                    </div>

                    {/* Action Buttons */}
                    <div className="flex flex-wrap gap-2">
                      <button
                        onClick={() => handleViewPolicy(policy)}
                        className="flex-1 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors text-sm font-medium flex items-center justify-center"
                      >
                        <FaEye className="mr-2" />
                        View Details
                      </button>
                      
                      <button
                        onClick={() => handleDownload(policy, 'policyDocument')}
                        className="bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 transition-colors text-sm font-medium flex items-center"
                      >
                        <FaDownload className="mr-2" />
                        Policy
                      </button>
                      
                      <button
                        onClick={() => handleDownload(policy, 'certificate')}
                        className="bg-purple-600 text-white px-4 py-2 rounded-lg hover:bg-purple-700 transition-colors text-sm font-medium flex items-center"
                      >
                        <FaFileAlt className="mr-2" />
                        Certificate
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-12 text-center">
            <FaShieldAlt className="w-16 h-16 text-gray-300 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">No Policies Found</h3>
            <p className="text-gray-600 mb-6">
              {searchTerm || filterStatus !== 'all' 
                ? 'No policies match your current search criteria.' 
                : 'You don\'t have any insurance policies yet.'}
            </p>
            {!searchTerm && filterStatus === 'all' && (
              <button
                onClick={() => navigate('/customer/contracts/create')}
                className="bg-blue-600 text-white px-6 py-3 rounded-lg hover:bg-blue-700 transition-colors font-medium"
              >
                Apply for Your First Policy
              </button>
            )}
          </div>
        )}

        {/* Policy Detail Modal */}
        {showPolicyModal && selectedPolicy && (
          <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
            <div className="bg-white rounded-xl shadow-xl max-w-4xl w-full max-h-[90vh] overflow-y-auto">
              
              {/* Modal Header */}
              <div className="p-6 border-b border-gray-200">
                <div className="flex items-center justify-between">
                  <h2 className="text-2xl font-bold text-gray-900 flex items-center">
                    <FaShieldAlt className="text-blue-600 mr-3" />
                    Policy Details
                  </h2>
                  <button
                    onClick={() => setShowPolicyModal(false)}
                    className="text-gray-400 hover:text-gray-600 transition-colors"
                  >
                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                </div>
              </div>

              {/* Modal Content */}
              <div className="p-6">
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                  
                  {/* Left Column */}
                  <div className="space-y-6">
                    
                    {/* Policy Information */}
                    <div>
                      <h3 className="text-lg font-semibold text-gray-900 mb-4">Policy Information</h3>
                      <div className="bg-gray-50 rounded-lg p-4 space-y-3">
                        <div className="flex justify-between">
                          <span className="text-gray-600">Policy Number:</span>
                          <span className="font-medium">{selectedPolicy.policyNumber}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-gray-600">Status:</span>
                          <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(selectedPolicy.status)}`}>
                            {selectedPolicy.status.replace('_', ' ').toUpperCase()}
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-gray-600">Issue Date:</span>
                          <span className="font-medium">{new Date(selectedPolicy.validityPeriod.issuedDate).toLocaleDateString()}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-gray-600">Valid From:</span>
                          <span className="font-medium">{new Date(selectedPolicy.validityPeriod.startDate).toLocaleDateString()}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-gray-600">Valid Until:</span>
                          <span className="font-medium">{new Date(selectedPolicy.validityPeriod.endDate).toLocaleDateString()}</span>
                        </div>
                      </div>
                    </div>

                    {/* Vehicle Information */}
                    <div>
                      <h3 className="text-lg font-semibold text-gray-900 mb-4">Vehicle Information</h3>
                      <div className="bg-gray-50 rounded-lg p-4 space-y-3">
                        <div className="flex justify-between">
                          <span className="text-gray-600">Make & Model:</span>
                          <span className="font-medium">{selectedPolicy.vehicleDetails.make} {selectedPolicy.vehicleDetails.model}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-gray-600">Year:</span>
                          <span className="font-medium">{selectedPolicy.vehicleDetails.year}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-gray-600">Plate Number:</span>
                          <span className="font-medium">{selectedPolicy.vehicleDetails.plateNumber}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-gray-600">Estimated Value:</span>
                          <span className="font-medium">{selectedPolicy.vehicleDetails.estimatedValue.toLocaleString()} ETB</span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Right Column */}
                  <div className="space-y-6">
                    
                    {/* Coverage Details */}
                    <div>
                      <h3 className="text-lg font-semibold text-gray-900 mb-4">Coverage Details</h3>
                      <div className="bg-gray-50 rounded-lg p-4 space-y-3">
                        <div className="flex justify-between">
                          <span className="text-gray-600">Coverage Type:</span>
                          <span className="font-medium capitalize">{selectedPolicy.coverageDetails.type}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-gray-600">Bodily Injury Limit:</span>
                          <span className="font-medium">{selectedPolicy.coverageDetails.limits.bodilyInjury.toLocaleString()} ETB</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-gray-600">Property Damage Limit:</span>
                          <span className="font-medium">{selectedPolicy.coverageDetails.limits.propertyDamage.toLocaleString()} ETB</span>
                        </div>
                      </div>
                    </div>

                    {/* Premium Information */}
                    <div>
                      <h3 className="text-lg font-semibold text-gray-900 mb-4">Premium Information</h3>
                      <div className="bg-gray-50 rounded-lg p-4 space-y-3">
                        <div className="flex justify-between">
                          <span className="text-gray-600">Total Premium:</span>
                          <span className="font-medium text-lg">{selectedPolicy.premiumDetails.totalPremium.toLocaleString()} ETB</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-gray-600">Payment Frequency:</span>
                          <span className="font-medium capitalize">{selectedPolicy.premiumDetails.paymentFrequency}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-gray-600">Next Payment Due:</span>
                          <span className="font-medium">{new Date(selectedPolicy.premiumDetails.nextPaymentDue).toLocaleDateString()}</span>
                        </div>
                      </div>
                    </div>

                    {/* Quick Actions */}
                    <div>
                      <h3 className="text-lg font-semibold text-gray-900 mb-4">Quick Actions</h3>
                      <div className="grid grid-cols-2 gap-3">
                        <button
                          onClick={() => handleDownload(selectedPolicy, 'policyDocument')}
                          className="bg-blue-600 text-white px-4 py-3 rounded-lg hover:bg-blue-700 transition-colors text-sm font-medium flex items-center justify-center"
                        >
                          <FaDownload className="mr-2" />
                          Download Policy
                        </button>
                        <button
                          onClick={() => handleDownload(selectedPolicy, 'certificate')}
                          className="bg-green-600 text-white px-4 py-3 rounded-lg hover:bg-green-700 transition-colors text-sm font-medium flex items-center justify-center"
                        >
                          <FaFileAlt className="mr-2" />
                          Certificate
                        </button>
                        <button
                          onClick={() => handleDownload(selectedPolicy, 'schedule')}
                          className="bg-purple-600 text-white px-4 py-3 rounded-lg hover:bg-purple-700 transition-colors text-sm font-medium flex items-center justify-center"
                        >
                          <FaCalendarAlt className="mr-2" />
                          Schedule
                        </button>
                        <button
                          onClick={() => window.print()}
                          className="bg-gray-600 text-white px-4 py-3 rounded-lg hover:bg-gray-700 transition-colors text-sm font-medium flex items-center justify-center"
                        >
                          <FaPrint className="mr-2" />
                          Print
                        </button>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Support Information */}
                <div className="mt-8 p-4 bg-blue-50 border border-blue-200 rounded-lg">
                  <div className="flex items-start">
                    <FaInfoCircle className="text-blue-600 mt-1 mr-3" />
                    <div>
                      <h4 className="text-sm font-semibold text-blue-900 mb-2">Need Help?</h4>
                      <p className="text-sm text-blue-800 mb-3">
                        If you have questions about your policy or need to make changes, our customer service team is here to help.
                      </p>
                      <div className="flex flex-wrap gap-4 text-sm">
                        <div className="flex items-center text-blue-700">
                          <FaPhone className="mr-2" />
                          <span>+251-11-123-4567</span>
                        </div>
                        <div className="flex items-center text-blue-700">
                          <FaEnvelope className="mr-2" />
                          <span>support@vims.com</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default MyPolicies;
