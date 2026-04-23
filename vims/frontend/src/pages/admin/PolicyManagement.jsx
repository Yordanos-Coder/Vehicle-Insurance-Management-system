import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  FaShieldAlt,
  FaChartBar,
  FaSearch,
  FaFilter,
  FaEye,
  FaEdit,
  FaCheckCircle,
  FaTimesCircle,
  FaExclamationTriangle,
  FaClock,
  FaMoneyBillWave,
  FaSort,
  FaSync,
  FaBan,
  FaPlay
} from 'react-icons/fa';
import api from '../../api';

const PolicyManagement = () => {
  const navigate = useNavigate();
  const [policies, setPolicies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');
  const [sortBy, setSortBy] = useState('newest');
  const [selectedPolicies, setSelectedPolicies] = useState([]);
  const [showBulkActions, setShowBulkActions] = useState(false);
  const [analytics, setAnalytics] = useState(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  useEffect(() => {
    fetchPolicies();
    fetchAnalytics();
  }, [currentPage, filterStatus, sortBy, searchTerm]);

  const fetchPolicies = async () => {
    try {
      setLoading(true);
      const response = await api.get('/api/policies/staff/policies', {
        params: {
          status: filterStatus,
          search: searchTerm,
          sortBy,
          page: currentPage,
          limit: 20
        }
      });
      setPolicies(response.data.data || []);
      setTotalPages(response.data.meta?.totalPages || 1);
    } catch (error) {
      console.error('Error fetching policies:', error);

      setPolicies([
        {
          _id: '1',
          policyNumber: 'POL-2024-000001',
          status: 'active',
          customerId: { fullName: 'John Doe', email: 'john@example.com' },
          vehicleDetails: {
            make: 'Toyota',
            model: 'Camry',
            year: 2022,
            plateNumber: 'AA-123456',
            estimatedValue: 1500000
          },
          coverageDetails: { type: 'comprehensive' },
          premiumDetails: { totalPremium: 45000 },
          validityPeriod: {
            startDate: '2024-01-01',
            endDate: '2024-12-31',
            issuedDate: '2024-01-01'
          }
        }
      ]);
    } finally {
      setLoading(false);
    }
  };

  const fetchAnalytics = async () => {
    try {
      const response = await api.get('/api/policies/admin/policies/analytics');
      setAnalytics(response.data.data);
    } catch (error) {
      console.error('Error fetching analytics:', error);

      setAnalytics({
        overview: {
          totalPolicies: 1250,
          activePolicies: 980,
          expiredPolicies: 200,
          cancelledPolicies: 70,
          expiringSoon: 45
        },
        financial: {
          totalPremium: 56250000,
          averagePremium: 45000
        }
      });
    }
  };

  const handleStatusUpdate = async (policyId, newStatus, reason) => {
    try {
      await api.put(`/api/policies/staff/policies/${policyId}/status`, {
        status: newStatus,
        reason
      });
      fetchPolicies();
      fetchAnalytics();
      
      alert('Policy status updated successfully');
    } catch (error) {
      console.error('Error updating policy status:', error);
      alert('Failed to update policy status');
    }
  };

  const handleBulkAction = async (action, reason) => {
    if (selectedPolicies.length === 0) {
      alert('Please select policies to perform bulk action');
      return;
    }

    try {
      await api.post('/api/policies/admin/policies/bulk-action', {
        action,
        policyIds: selectedPolicies,
        reason
      });
      setSelectedPolicies([]);
      setShowBulkActions(false);
      fetchPolicies();
      fetchAnalytics();
      
      alert(`Bulk ${action} completed successfully`);
    } catch (error) {
      console.error('Error performing bulk action:', error);
      alert(`Failed to perform bulk ${action}`);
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

  const handleSelectPolicy = (policyId) => {
    setSelectedPolicies(prev => {
      if (prev.includes(policyId)) {
        return prev.filter(id => id !== policyId);
      } else {
        return [...prev, policyId];
      }
    });
  };

  const handleSelectAll = () => {
    if (selectedPolicies.length === policies.length) {
      setSelectedPolicies([]);
    } else {
      setSelectedPolicies(policies.map(p => p._id));
    }
  };

  if (loading && policies.length === 0) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="text-gray-600 mt-4">Loading policy management...</p>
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
                <FaShieldAlt className="text-purple-600 mr-3" />
                Policy Management
              </h1>
              <p className="text-gray-600 mt-2">
                Manage and monitor all generated insurance policies
              </p>
            </div>
            <div className="mt-4 sm:mt-0 flex space-x-3">
              <button
                onClick={() => fetchPolicies()}
                className="bg-gray-600 text-white px-4 py-2 rounded-lg hover:bg-gray-700 transition-colors font-medium flex items-center"
              >
                <FaSync className="mr-2" />
                Refresh
              </button>
              <button
                onClick={() => navigate('/admin/reports/policies')}
                className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors font-medium flex items-center"
              >
                <FaChartBar className="mr-2" />
                Reports
              </button>
            </div>
          </div>
        </div>

        {/* Analytics Cards */}
        {analytics && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-6 mb-8">
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
              <div className="flex items-center">
                <FaShieldAlt className="text-blue-600 text-2xl mr-4" />
                <div>
                  <p className="text-sm text-gray-600">Total Policies</p>
                  <p className="text-2xl font-bold text-gray-900">{analytics.overview.totalPolicies.toLocaleString()}</p>
                </div>
              </div>
            </div>
            
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
              <div className="flex items-center">
                <FaCheckCircle className="text-green-600 text-2xl mr-4" />
                <div>
                  <p className="text-sm text-gray-600">Active Policies</p>
                  <p className="text-2xl font-bold text-gray-900">{analytics.overview.activePolicies.toLocaleString()}</p>
                </div>
              </div>
            </div>
            
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
              <div className="flex items-center">
                <FaExclamationTriangle className="text-yellow-600 text-2xl mr-4" />
                <div>
                  <p className="text-sm text-gray-600">Expiring Soon</p>
                  <p className="text-2xl font-bold text-gray-900">{analytics.overview.expiringSoon.toLocaleString()}</p>
                </div>
              </div>
            </div>
            
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
              <div className="flex items-center">
                <FaMoneyBillWave className="text-purple-600 text-2xl mr-4" />
                <div>
                  <p className="text-sm text-gray-600">Total Premium</p>
                  <p className="text-2xl font-bold text-gray-900">{(analytics.financial.totalPremium / 1000000).toFixed(1)}M ETB</p>
                </div>
              </div>
            </div>
            
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
              <div className="flex items-center">
                <FaChartBar className="text-indigo-600 text-2xl mr-4" />
                <div>
                  <p className="text-sm text-gray-600">Avg Premium</p>
                  <p className="text-2xl font-bold text-gray-900">{(analytics.financial.averagePremium / 1000).toFixed(0)}K ETB</p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Filters and Search */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 mb-8">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-4">
            
            {/* Search */}
            <div className="relative">
              <FaSearch className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                placeholder="Search policies..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
              />
            </div>

            {/* Status Filter */}
            <div className="relative">
              <FaFilter className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
              <select
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent appearance-none"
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
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent appearance-none"
              >
                <option value="newest">Newest First</option>
                <option value="oldest">Oldest First</option>
                <option value="expiry">Expiry Date</option>
                <option value="premium">Premium Amount</option>
              </select>
            </div>

            {/* Bulk Actions Toggle */}
            <div className="flex items-center">
              <button
                onClick={() => setShowBulkActions(!showBulkActions)}
                className={`w-full py-2 px-4 rounded-lg font-medium transition-colors ${
                  showBulkActions 
                    ? 'bg-purple-600 text-white' 
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                Bulk Actions {selectedPolicies.length > 0 && `(${selectedPolicies.length})`}
              </button>
            </div>
          </div>

          {/* Bulk Actions Panel */}
          {showBulkActions && (
            <div className="border-t border-gray-200 pt-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-4">
                  <button
                    onClick={handleSelectAll}
                    className="text-sm text-purple-600 hover:text-purple-700 font-medium"
                  >
                    {selectedPolicies.length === policies.length ? 'Deselect All' : 'Select All'}
                  </button>
                  <span className="text-sm text-gray-600">
                    {selectedPolicies.length} selected
                  </span>
                </div>
                
                {selectedPolicies.length > 0 && (
                  <div className="flex space-x-2">
                    <button
                      onClick={() => {
                        const reason = prompt('Enter reason for activation:');
                        if (reason) handleBulkAction('activate', reason);
                      }}
                      className="bg-green-600 text-white px-3 py-1 rounded text-sm hover:bg-green-700 transition-colors flex items-center"
                    >
                      <FaPlay className="mr-1" />
                      Activate
                    </button>
                    <button
                      onClick={() => {
                        const reason = prompt('Enter reason for suspension:');
                        if (reason) handleBulkAction('suspend', reason);
                      }}
                      className="bg-yellow-600 text-white px-3 py-1 rounded text-sm hover:bg-yellow-700 transition-colors flex items-center"
                    >
                      <FaBan className="mr-1" />
                      Suspend
                    </button>
                    <button
                      onClick={() => {
                        const reason = prompt('Enter reason for cancellation:');
                        if (reason && window.confirm('Are you sure you want to cancel selected policies?')) {
                          handleBulkAction('cancel', reason);
                        }
                      }}
                      className="bg-red-600 text-white px-3 py-1 rounded text-sm hover:bg-red-700 transition-colors flex items-center"
                    >
                      <FaTimesCircle className="mr-1" />
                      Cancel
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Policies Table */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  {showBulkActions && (
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      <input
                        type="checkbox"
                        checked={selectedPolicies.length === policies.length && policies.length > 0}
                        onChange={handleSelectAll}
                        className="rounded border-gray-300 text-purple-600 focus:ring-purple-500"
                      />
                    </th>
                  )}
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Policy Details
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Customer
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Vehicle
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Coverage
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Premium
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Status
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {policies.map((policy) => (
                  <tr key={policy._id} className="hover:bg-gray-50">
                    {showBulkActions && (
                      <td className="px-6 py-4 whitespace-nowrap">
                        <input
                          type="checkbox"
                          checked={selectedPolicies.includes(policy._id)}
                          onChange={() => handleSelectPolicy(policy._id)}
                          className="rounded border-gray-300 text-purple-600 focus:ring-purple-500"
                        />
                      </td>
                    )}
                    
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div>
                        <div className="text-sm font-medium text-gray-900">{policy.policyNumber}</div>
                        <div className="text-sm text-gray-500">
                          Issued: {new Date(policy.validityPeriod.issuedDate).toLocaleDateString()}
                        </div>
                        <div className="text-sm text-gray-500">
                          Expires: {new Date(policy.validityPeriod.endDate).toLocaleDateString()}
                        </div>
                      </div>
                    </td>
                    
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div>
                        <div className="text-sm font-medium text-gray-900">{policy.customerId?.fullName}</div>
                        <div className="text-sm text-gray-500">{policy.customerId?.email}</div>
                      </div>
                    </td>
                    
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div>
                        <div className="text-sm font-medium text-gray-900">
                          {policy.vehicleDetails.year} {policy.vehicleDetails.make} {policy.vehicleDetails.model}
                        </div>
                        <div className="text-sm text-gray-500">{policy.vehicleDetails.plateNumber}</div>
                        <div className="text-sm text-gray-500">
                          Value: {policy.vehicleDetails.estimatedValue.toLocaleString()} ETB
                        </div>
                      </div>
                    </td>
                    
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800 capitalize">
                        {policy.coverageDetails.type}
                      </span>
                    </td>
                    
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm font-medium text-gray-900">
                        {policy.premiumDetails.totalPremium.toLocaleString()} ETB
                      </div>
                    </td>
                    
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${getStatusColor(policy.status)}`}>
                        {getStatusIcon(policy.status)}
                        <span className="ml-1 capitalize">{policy.status.replace('_', ' ')}</span>
                      </span>
                    </td>
                    
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                      <div className="flex space-x-2">
                        <button
                          onClick={() => navigate(`/admin/policies/${policy._id}`)}
                          className="text-blue-600 hover:text-blue-900 transition-colors"
                          title="View Details"
                        >
                          <FaEye />
                        </button>
                        
                        <div className="relative group">
                          <button className="text-gray-600 hover:text-gray-900 transition-colors">
                            <FaEdit />
                          </button>
                          <div className="absolute right-0 mt-2 w-48 bg-white rounded-md shadow-lg z-10 hidden group-hover:block">
                            <div className="py-1">
                              <button
                                onClick={() => {
                                  const reason = prompt('Enter reason for activation:');
                                  if (reason) handleStatusUpdate(policy._id, 'active', reason);
                                }}
                                className="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 w-full text-left"
                              >
                                Activate
                              </button>
                              <button
                                onClick={() => {
                                  const reason = prompt('Enter reason for suspension:');
                                  if (reason) handleStatusUpdate(policy._id, 'suspended', reason);
                                }}
                                className="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 w-full text-left"
                              >
                                Suspend
                              </button>
                              <button
                                onClick={() => {
                                  const reason = prompt('Enter reason for cancellation:');
                                  if (reason && window.confirm('Are you sure you want to cancel this policy?')) {
                                    handleStatusUpdate(policy._id, 'cancelled', reason);
                                  }
                                }}
                                className="block px-4 py-2 text-sm text-red-700 hover:bg-red-50 w-full text-left"
                              >
                                Cancel
                              </button>
                            </div>
                          </div>
                        </div>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="bg-white px-4 py-3 flex items-center justify-between border-t border-gray-200 sm:px-6">
              <div className="flex-1 flex justify-between sm:hidden">
                <button
                  onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                  disabled={currentPage === 1}
                  className="relative inline-flex items-center px-4 py-2 border border-gray-300 text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 disabled:opacity-50"
                >
                  Previous
                </button>
                <button
                  onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                  disabled={currentPage === totalPages}
                  className="ml-3 relative inline-flex items-center px-4 py-2 border border-gray-300 text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 disabled:opacity-50"
                >
                  Next
                </button>
              </div>
              <div className="hidden sm:flex-1 sm:flex sm:items-center sm:justify-between">
                <div>
                  <p className="text-sm text-gray-700">
                    Page <span className="font-medium">{currentPage}</span> of{' '}
                    <span className="font-medium">{totalPages}</span>
                  </p>
                </div>
                <div>
                  <nav className="relative z-0 inline-flex rounded-md shadow-sm -space-x-px">
                    <button
                      onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                      disabled={currentPage === 1}
                      className="relative inline-flex items-center px-2 py-2 rounded-l-md border border-gray-300 bg-white text-sm font-medium text-gray-500 hover:bg-gray-50 disabled:opacity-50"
                    >
                      Previous
                    </button>
                    <button
                      onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                      disabled={currentPage === totalPages}
                      className="relative inline-flex items-center px-2 py-2 rounded-r-md border border-gray-300 bg-white text-sm font-medium text-gray-500 hover:bg-gray-50 disabled:opacity-50"
                    >
                      Next
                    </button>
                  </nav>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Empty State */}
        {policies.length === 0 && !loading && (
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-12 text-center">
            <FaShieldAlt className="w-16 h-16 text-gray-300 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">No Policies Found</h3>
            <p className="text-gray-600">
              {searchTerm || filterStatus !== 'all' 
                ? 'No policies match your current search criteria.' 
                : 'No policies have been generated yet.'}
            </p>
          </div>
        )}
      </div>
    </div>
  );
};

export default PolicyManagement;
