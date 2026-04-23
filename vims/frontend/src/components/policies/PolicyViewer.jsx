import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  FaShieldAlt,
  FaFileContract,
  FaCalendarAlt,
  FaMoneyBillWave,
  FaInfoCircle,
  FaEye,
  FaDownload,
  FaPrint,
  FaSearch,
  FaFilter,
  FaSortAmountDown,
  FaCheckCircle,
  FaClock,
  FaExclamationTriangle,
  FaTimes,
  FaExpand,
  FaCompress,
  FaBookmark,
  FaShare,
  FaAward,
  FaStar,
  FaChartLine,
  FaHistory,
  FaLock
} from 'react-icons/fa';
import api from '../../api';
import { formatCurrency } from '../../utils/currency';

const PolicyViewer = () => {
  const [policies, setPolicies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedPolicy, setSelectedPolicy] = useState(null);
  const [viewMode, setViewMode] = useState('grid');
  const [filterStatus, setFilterStatus] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [sortBy, setSortBy] = useState('newest');
  const [expandedCard, setExpandedCard] = useState(null);

  useEffect(() => {
    loadPolicies();
  }, []);

  const loadPolicies = async () => {
    try {
      const response = await api.get('/api/policies/my-policies');
      setPolicies(response.data?.data || []);
    } catch (error) {
      console.error('Failed to load policies:', error);
    } finally {
      setLoading(false);
    }
  };

  const getStatusColor = (status) => {
    switch (status?.toLowerCase()) {
      case 'active': return 'bg-green-100 text-green-800 border-green-200';
      case 'pending': return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      case 'expired': return 'bg-red-100 text-red-800 border-red-200';
      case 'renewal_due': return 'bg-orange-100 text-orange-800 border-orange-200';
      default: return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  const getStatusIcon = (status) => {
    switch (status?.toLowerCase()) {
      case 'active': return <FaCheckCircle className="text-green-600" />;
      case 'pending': return <FaClock className="text-yellow-600" />;
      case 'expired': return <FaTimes className="text-red-600" />;
      case 'renewal_due': return <FaExclamationTriangle className="text-orange-600" />;
      default: return <FaClock className="text-gray-600" />;
    }
  };

  const filteredPolicies = policies.filter(policy => {
    const matchesSearch = policy.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         policy.type?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         policy.policyNumber?.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesFilter = filterStatus === 'all' || policy.status?.toLowerCase() === filterStatus;
    
    return matchesSearch && matchesFilter;
  });

  const sortedPolicies = [...filteredPolicies].sort((a, b) => {
    switch (sortBy) {
      case 'newest':
        return new Date(b.createdAt) - new Date(a.createdAt);
      case 'oldest':
        return new Date(a.createdAt) - new Date(b.createdAt);
      case 'premium_high':
        return (b.premium || 0) - (a.premium || 0);
      case 'premium_low':
        return (a.premium || 0) - (b.premium || 0);
      case 'name':
        return (a.name || '').localeCompare(b.name || '');
      default:
        return 0;
    }
  });

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-96">
        <div className="text-center">
          <div className="animate-spin rounded-full h-16 w-16 border-4 border-blue-200 border-t-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600 font-medium">Loading policies...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto p-6">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">Policy Viewer</h1>
        <p className="text-gray-600">View and manage your insurance policies</p>
      </div>

      {/* Controls */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 mb-6">
        <div className="flex flex-col lg:flex-row gap-4 items-center justify-between">
          {/* Search */}
          <div className="relative flex-1 max-w-md">
            <FaSearch className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              placeholder="Search policies..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>

          {/* Filters */}
          <div className="flex gap-3">
            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="all">All Status</option>
              <option value="active">Active</option>
              <option value="pending">Pending</option>
              <option value="expired">Expired</option>
              <option value="renewal_due">Renewal Due</option>
            </select>

            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="newest">Newest First</option>
              <option value="oldest">Oldest First</option>
              <option value="premium_high">Premium: High to Low</option>
              <option value="premium_low">Premium: Low to High</option>
              <option value="name">Name A-Z</option>
            </select>

            <div className="flex border border-gray-300 rounded-lg overflow-hidden">
              <button
                onClick={() => setViewMode('grid')}
                className={`px-3 py-2 ${viewMode === 'grid' ? 'bg-blue-600 text-white' : 'bg-white text-gray-600 hover:bg-gray-50'}`}
              >
                Grid
              </button>
              <button
                onClick={() => setViewMode('list')}
                className={`px-3 py-2 ${viewMode === 'list' ? 'bg-blue-600 text-white' : 'bg-white text-gray-600 hover:bg-gray-50'}`}
              >
                List
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Policies Display */}
      {sortedPolicies.length === 0 ? (
        <div className="text-center py-12">
          <FaShieldAlt className="text-6xl text-gray-300 mx-auto mb-4" />
          <h3 className="text-xl font-semibold text-gray-900 mb-2">No Policies Found</h3>
          <p className="text-gray-600 mb-6">
            {searchTerm || filterStatus !== 'all' 
              ? 'Try adjusting your search or filter criteria'
              : 'You don\'t have any insurance policies yet'
            }
          </p>
          {!searchTerm && filterStatus === 'all' && (
            <button className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors">
              Browse Available Policies
            </button>
          )}
        </div>
      ) : (
        <div className={viewMode === 'grid' ? 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6' : 'space-y-4'}>
          {sortedPolicies.map((policy) => (
            <motion.div
              key={policy._id}
              layout
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className={`bg-white rounded-xl shadow-sm border border-gray-200 hover:shadow-md transition-all duration-200 ${
                viewMode === 'list' ? 'p-6' : 'p-6'
              }`}
            >
              {/* Policy Header */}
              <div className="flex items-start justify-between mb-4">
                <div className="flex items-center space-x-3">
                  <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
                    <FaShieldAlt className="text-blue-600 text-xl" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-gray-900">{policy.name || 'Insurance Policy'}</h3>
                    <p className="text-sm text-gray-500">#{policy.policyNumber || policy._id?.slice(-8)}</p>
                  </div>
                </div>
                <div className={`px-3 py-1 rounded-full text-xs font-medium border ${getStatusColor(policy.status)}`}>
                  <div className="flex items-center space-x-1">
                    {getStatusIcon(policy.status)}
                    <span className="capitalize">{policy.status || 'Unknown'}</span>
                  </div>
                </div>
              </div>

              {/* Policy Details */}
              <div className="space-y-3 mb-4">
                <div className="flex justify-between items-center">
                  <span className="text-sm text-gray-600">Type:</span>
                  <span className="text-sm font-medium text-gray-900">{policy.type || 'N/A'}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm text-gray-600">Premium:</span>
                  <span className="text-sm font-medium text-gray-900">
                    {policy.premium ? formatCurrency(policy.premium) : 'N/A'}
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm text-gray-600">Coverage:</span>
                  <span className="text-sm font-medium text-gray-900">
                    {policy.coverage ? formatCurrency(policy.coverage) : 'N/A'}
                  </span>
                </div>
                {policy.expiryDate && (
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-gray-600">Expires:</span>
                    <span className="text-sm font-medium text-gray-900">
                      {new Date(policy.expiryDate).toLocaleDateString()}
                    </span>
                  </div>
                )}
              </div>

              {/* Actions */}
              <div className="flex space-x-2 pt-4 border-t border-gray-100">
                <button
                  onClick={() => setSelectedPolicy(policy)}
                  className="flex-1 flex items-center justify-center space-x-2 px-3 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                >
                  <FaEye className="w-4 h-4" />
                  <span>View</span>
                </button>
                <button className="flex items-center justify-center px-3 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors">
                  <FaDownload className="w-4 h-4 text-gray-600" />
                </button>
                <button className="flex items-center justify-center px-3 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors">
                  <FaPrint className="w-4 h-4 text-gray-600" />
                </button>
              </div>
            </motion.div>
          ))}
        </div>
      )}

      {/* Policy Detail Modal */}
      <AnimatePresence>
        {selectedPolicy && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50"
            onClick={() => setSelectedPolicy(null)}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white rounded-xl shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="p-6">
                <div className="flex items-center justify-between mb-6">
                  <h2 className="text-2xl font-bold text-gray-900">Policy Details</h2>
                  <button
                    onClick={() => setSelectedPolicy(null)}
                    className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
                  >
                    <FaTimes className="w-5 h-5 text-gray-500" />
                  </button>
                </div>

                <div className="space-y-6">
                  {/* Policy Overview */}
                  <div className="bg-gray-50 rounded-lg p-4">
                    <h3 className="font-semibold text-gray-900 mb-3">Policy Overview</h3>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <p className="text-sm text-gray-600">Policy Number</p>
                        <p className="font-medium">{selectedPolicy.policyNumber || selectedPolicy._id?.slice(-8)}</p>
                      </div>
                      <div>
                        <p className="text-sm text-gray-600">Status</p>
                        <div className={`inline-flex items-center space-x-1 px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(selectedPolicy.status)}`}>
                          {getStatusIcon(selectedPolicy.status)}
                          <span className="capitalize">{selectedPolicy.status || 'Unknown'}</span>
                        </div>
                      </div>
                      <div>
                        <p className="text-sm text-gray-600">Type</p>
                        <p className="font-medium">{selectedPolicy.type || 'N/A'}</p>
                      </div>
                      <div>
                        <p className="text-sm text-gray-600">Premium</p>
                        <p className="font-medium">{selectedPolicy.premium ? formatCurrency(selectedPolicy.premium) : 'N/A'}</p>
                      </div>
                    </div>
                  </div>

                  {/* Coverage Details */}
                  {selectedPolicy.coverageDetails && (
                    <div>
                      <h3 className="font-semibold text-gray-900 mb-3">Coverage Details</h3>
                      <div className="bg-blue-50 rounded-lg p-4">
                        <p className="text-blue-800">{selectedPolicy.coverageDetails}</p>
                      </div>
                    </div>
                  )}

                  {/* Terms and Conditions */}
                  {selectedPolicy.terms && (
                    <div>
                      <h3 className="font-semibold text-gray-900 mb-3">Terms & Conditions</h3>
                      <div className="bg-gray-50 rounded-lg p-4 max-h-40 overflow-y-auto">
                        <p className="text-sm text-gray-700 whitespace-pre-wrap">{selectedPolicy.terms}</p>
                      </div>
                    </div>
                  )}

                  {/* Actions */}
                  <div className="flex space-x-3 pt-4 border-t border-gray-200">
                    <button className="flex-1 flex items-center justify-center space-x-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors">
                      <FaDownload className="w-4 h-4" />
                      <span>Download PDF</span>
                    </button>
                    <button className="flex-1 flex items-center justify-center space-x-2 px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors">
                      <FaPrint className="w-4 h-4" />
                      <span>Print</span>
                    </button>
                    <button className="flex-1 flex items-center justify-center space-x-2 px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors">
                      <FaShare className="w-4 h-4" />
                      <span>Share</span>
                    </button>
                  </div>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default PolicyViewer;
