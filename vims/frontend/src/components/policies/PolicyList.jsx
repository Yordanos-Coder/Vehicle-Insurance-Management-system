import React, { useState, useEffect } from 'react';
import axios from 'axios';
import api from '../../api';
import PolicyCard from './PolicyCard';
import PolicyForm from './PolicyForm';
import PolicyStats from './PolicyStats';
import {
  FaSearch,
  FaFilter,
  FaPlus,
  FaDownload,
  FaSync,
  FaExclamationCircle,
  FaShieldAlt,
  FaChevronLeft,
  FaChevronRight
} from 'react-icons/fa';

const PolicyList = ({ isAdmin = false, customerId = null }) => {
  const [policies, setPolicies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [editingPolicy, setEditingPolicy] = useState(null);
  const [stats, setStats] = useState(null);
  const [filters, setFilters] = useState({
    search: '',
    status: '',
    page: 1,
    limit: 10,
    sortBy: 'createdAt',
    sortOrder: 'desc'
  });
  
  const [pagination, setPagination] = useState({
    total: 0,
    pages: 1,
    hasNext: false,
    hasPrev: false
  });

  const API_BASE = process.env.REACT_APP_API_BASE || 'http://localhost:5000';
  const fetchPolicies = async () => {
    try {
      setLoading(true);
      setError('');
      
      const token = localStorage.getItem('token');
      const config = {
        headers: { Authorization: `Bearer ${token}` },
        params: customerId ? { customerId, ...filters } : filters
      };
      const endpoint = isAdmin ? '/admin/policies' : '/customers/policies';
      console.debug(`Fetching policies endpoint: ${endpoint}`, { params: config.params });
      const response = await api.get(endpoint, { params: config.params });
      const body = response.data;

      if (body?.data?.docs) {
        setPolicies(Array.isArray(body.data.docs) ? body.data.docs : []);
        setPagination({
          total: body.data.totalDocs || 0,
          pages: body.data.totalPages || 1,
          hasNext: body.data.hasNextPage || false,
          hasPrev: body.data.hasPrevPage || false
        });
      } else if (Array.isArray(body)) {

        setPolicies(body);
      } else if (Array.isArray(body?.data)) {
        setPolicies(body.data);
      } else if (Array.isArray(body?.data?.policies)) {
        setPolicies(body.data.policies);
      } else {

        setPolicies(body.policies || body.items || []);
      }
    } catch (err) {
      console.error('Fetch policies error:', err);

      const message = err?.response?.data?.message || err?.message || 'Failed to fetch policies';
      setError(message);
    } finally {
      setLoading(false);
    }
  };
  const fetchStats = async () => {
    if (!isAdmin) return;
    
    try {
      const token = localStorage.getItem('token');
      const config = {
        headers: { Authorization: `Bearer ${token}` }
      };
      
      const resp = await api.get('/admin/policies/stats/overview');
      setStats(resp.data.data);
    } catch (err) {
      console.error('Fetch stats error:', err);
    }
  };

  useEffect(() => {
    fetchPolicies();
    fetchStats();
  }, [filters]);
  const handleCreatePolicy = async (policyData) => {
    try {
      const token = localStorage.getItem('token');
      const config = {
        headers: { Authorization: `Bearer ${token}` }
      };
      
      await api.post('/admin/policies', policyData);
      setShowForm(false);
      fetchPolicies();
      fetchStats();
    } catch (err) {
      console.error('Create policy error:', err);
      alert(err.response?.data?.message || 'Failed to create policy');
    }
  };

  const handleUpdatePolicy = async (id, policyData) => {
    try {
      const token = localStorage.getItem('token');
      const config = {
        headers: { Authorization: `Bearer ${token}` }
      };
      
      await api.put(`/admin/policies/${id}`, policyData);
      setEditingPolicy(null);
      fetchPolicies();
      fetchStats();
    } catch (err) {
      console.error('Update policy error:', err);
      alert(err.response?.data?.message || 'Failed to update policy');
    }
  };

  const handleDeletePolicy = async (policy) => {
    if (!window.confirm(`Are you sure you want to cancel policy ${policy.policyNumber}?`)) {
      return;
    }
    
    try {
      const token = localStorage.getItem('token');
      const config = {
        headers: { Authorization: `Bearer ${token}` }
      };
      
      await api.delete(`/admin/policies/${policy._id}`);
      fetchPolicies();
      fetchStats();
    } catch (err) {
      console.error('Delete policy error:', err);
      alert(err.response?.data?.message || 'Failed to delete policy');
    }
  };
  const handleFilterChange = (key, value) => {
    setFilters(prev => ({
      ...prev,
      [key]: value,
      page: key !== 'page' ? 1 : value
    }));
  };

  const handleSearch = (e) => {
    e.preventDefault();
    fetchPolicies();
  };
  const exportToCSV = () => {
    const headers = ['Policy Number', 'Customer', 'Vehicle', 'Premium', 'Status', 'Effective Date', 'Expiry Date'];
    const csvData = policies.map(policy => [
      policy.policyNumber,
      policy.customerName,
      `${policy.vehicle.make} ${policy.vehicle.model}`,
      `$${policy.premium.amount}`,
      policy.status,
      new Date(policy.effectiveDate).toLocaleDateString(),
      new Date(policy.expiryDate).toLocaleDateString()
    ]);
    
    const csvContent = [
      headers.join(','),
      ...csvData.map(row => row.join(','))
    ].join('\n');
    
    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `policies_${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            {customerId ? 'My Policies' : 'Policy Management'}
          </h1>
          <p className="text-gray-600">
            {customerId 
              ? 'View and manage your insurance policies' 
              : 'Manage all insurance policies in the system'
            }
          </p>
        </div>
        
        <div className="flex items-center gap-3">
          {isAdmin && (
            <button
              onClick={exportToCSV}
              className="flex items-center gap-2 px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors"
            >
              <FaDownload />
              Export CSV
            </button>
          )}
          
          {isAdmin && (
            <button
              onClick={() => setShowForm(true)}
              className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
            >
              <FaPlus />
              New Policy
            </button>
          )}
          
          <button
            onClick={() => {
              fetchPolicies();
              fetchStats();
            }}
            disabled={loading}
            className="p-2 text-gray-600 hover:bg-gray-100 rounded-lg disabled:opacity-50"
          >
            <FaSync className={loading ? 'animate-spin' : ''} />
          </button>
        </div>
      </div>

      {/* Stats Dashboard */}
      {stats && <PolicyStats stats={stats} />}

      {/* Filters */}
      <div className="bg-white rounded-xl shadow p-4">
        <form onSubmit={handleSearch} className="space-y-4">
          <div className="flex flex-col md:flex-row gap-4">
            {/* Search */}
            <div className="flex-1">
              <div className="relative">
                <FaSearch className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
                <input
                  type="text"
                  placeholder="Search by policy number, customer, or vehicle..."
                  value={filters.search}
                  onChange={(e) => handleFilterChange('search', e.target.value)}
                  className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                />
              </div>
            </div>
            
            {/* Status Filter */}
            <div className="w-full md:w-48">
              <div className="relative">
                <FaFilter className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
                <select
                  value={filters.status}
                  onChange={(e) => handleFilterChange('status', e.target.value)}
                  className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg appearance-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                >
                  <option value="">All Status</option>
                  <option value="active">Active</option>
                  <option value="pending">Pending</option>
                  <option value="expired">Expired</option>
                  <option value="cancelled">Cancelled</option>
                  <option value="under-review">Under Review</option>
                </select>
              </div>
            </div>
            
            {/* Sort */}
            <div className="w-full md:w-48">
              <select
                value={filters.sortBy}
                onChange={(e) => handleFilterChange('sortBy', e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              >
                <option value="createdAt">Date Created</option>
                <option value="expiryDate">Expiry Date</option>
                <option value="premium.amount">Premium Amount</option>
                <option value="customerName">Customer Name</option>
              </select>
            </div>
          </div>
        </form>
      </div>

      {/* Policy Form Modal */}
      {(showForm || editingPolicy) && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl shadow-2xl max-w-4xl w-full max-h-[90vh] overflow-y-auto">
            <PolicyForm
              policy={editingPolicy}
              onSubmit={editingPolicy ? 
                (data) => handleUpdatePolicy(editingPolicy._id, data) :
                handleCreatePolicy
              }
              onCancel={() => {
                setShowForm(false);
                setEditingPolicy(null);
              }}
            />
          </div>
        </div>
      )}

      {/* Loading State */}
      {loading && !policies.length && (
        <div className="text-center py-12">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading policies...</p>
        </div>
      )}

      {/* Error State */}
      {error && !loading && (
        <div className="bg-red-50 border border-red-200 rounded-xl p-4 flex items-center justify-between">
          <div className="flex items-center gap-3 text-red-700">
            <FaExclamationCircle className="text-xl" />
            <div>
              <p className="font-medium">Error Loading Policies</p>
              <p className="text-sm">{error}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => {
                setError('');
                fetchPolicies();
              }}
              className="px-3 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
            >
              Retry
            </button>
            <button
              onClick={() => window.location.reload()}
              className="px-3 py-2 border rounded-lg hover:bg-gray-100"
            >
              Refresh Page
            </button>
          </div>
        </div>
      )}

      {/* Empty State */}
      {!loading && !error && policies.length === 0 && (
        <div className="text-center py-12 bg-white rounded-xl shadow">
          <div className="w-24 h-24 mx-auto mb-4 bg-blue-50 rounded-full flex items-center justify-center">
            <FaShieldAlt className="text-4xl text-blue-500" />
          </div>
          <h3 className="text-xl font-bold text-gray-900 mb-2">No Policies Match Your Search</h3>
          <p className="text-gray-600 mb-4">We couldn't find policies matching your current filters.</p>
          <div className="text-sm text-gray-500 max-w-xl mx-auto mb-6">
            <p className="mb-2">Helpful tips:</p>
            <ul className="list-disc list-inside text-left mx-auto" style={{maxWidth: 560}}>
              <li>Try a different policy number, customer name, or vehicle registration.</li>
              <li>Clear the status filter to view all policies.</li>
              <li>Ensure your account has the correct permissions to view policies.</li>
            </ul>
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
            <a
              href="/policies"
              className="px-5 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
            >
              View Terms & Conditions
            </a>

            {isAdmin ? (
              <button
                onClick={() => setShowForm(true)}
                className="px-5 py-2 border rounded-lg hover:bg-gray-100"
              >
                Create Policy
              </button>
            ) : (
              <a
                href="/customer/policies"
                className="px-5 py-2 border rounded-lg hover:bg-gray-100"
              >
                Browse Available Policies
              </a>
            )}

            <a href="mailto:support@yourcompany.com" className="px-5 py-2 text-sm text-gray-700 underline">Contact Support</a>
          </div>
        </div>
      )}

      {/* Policies Grid */}
      {!loading && policies.length > 0 && (
        <>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {policies.map(policy => (
              <PolicyCard
                key={policy._id}
                policy={policy}
                onView={(p) => setEditingPolicy(p)}
                onEdit={(p) => setEditingPolicy(p)}
                onDelete={handleDeletePolicy}
                isAdmin={isAdmin}
              />
            ))}
          </div>

          {/* Pagination */}
          {pagination.pages > 1 && (
            <div className="flex items-center justify-between bg-white rounded-xl shadow p-4">
              <div className="text-sm text-gray-600">
                Showing {((filters.page - 1) * filters.limit) + 1} to{' '}
                {Math.min(filters.page * filters.limit, pagination.total)} of{' '}
                {pagination.total} policies
              </div>
              
              <div className="flex items-center gap-2">
                <button
                  onClick={() => handleFilterChange('page', filters.page - 1)}
                  disabled={!pagination.hasPrev}
                  className="p-2 rounded-lg hover:bg-gray-100 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <FaChevronLeft />
                </button>
                
                {[...Array(Math.min(5, pagination.pages))].map((_, i) => {
                  const pageNum = i + 1;
                  return (
                    <button
                      key={pageNum}
                      onClick={() => handleFilterChange('page', pageNum)}
                      className={`w-10 h-10 rounded-lg ${
                        filters.page === pageNum
                          ? 'bg-blue-600 text-white'
                          : 'hover:bg-gray-100'
                      }`}
                    >
                      {pageNum}
                    </button>
                  );
                })}
                
                {pagination.pages > 5 && (
                  <span className="px-2">...</span>
                )}
                
                <button
                  onClick={() => handleFilterChange('page', filters.page + 1)}
                  disabled={!pagination.hasNext}
                  className="p-2 rounded-lg hover:bg-gray-100 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <FaChevronRight />
                </button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default PolicyList;
