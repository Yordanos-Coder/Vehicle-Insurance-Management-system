import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
// Priority column removed from complaints table
import { 
  FaSearch, 
  FaEye, 
  FaReply, 
  FaClock, 
  FaCheckCircle, 
  FaExclamationTriangle,
  FaUser,
  FaEnvelope,
  FaPhone,
  FaFileAlt,
  FaTimes,
  FaPaperPlane,
  FaSpinner,
  FaSort,
  FaSortUp,
  FaSortDown,
  
  FaChevronLeft,
  FaChevronRight
} from 'react-icons/fa';
import { API_BASE, getAuthHeaders } from '../../api/auth';
import ComplaintAnalyticsDashboard from '../../components/customer/ComplaintAnalyticsDashboard';
import './Complaints.css';

const statusColors = {
  pending: 'bg-yellow-100 text-yellow-800 border-yellow-200',
  resolved: 'bg-green-100 text-green-800 border-green-200',
  closed: 'bg-gray-100 text-gray-800 border-gray-200'
};

const categoryLabels = {
  claim_processing: 'Claim Processing',
  policy_management: 'Policy Management',
  payment_billing: 'Payment & Billing',
  customer_service: 'Customer Service',
  technical_issues: 'Technical Issues',
  documentation: 'Documentation',
  other: 'Other',
  // Legacy values for backward compatibility
  'Premium Calculation Issue': 'Premium Calculation Issue',
  'Policy Renewal Problem': 'Policy Renewal Problem',
  'Claim Processing Delay': 'Claim Processing Delay',
  'Document Verification': 'Document Verification',
  'Cashless Garage Issue': 'Cashless Garage Issue',
  'Surveyor Appointment Delay': 'Surveyor Appointment Delay',
  'Claim Rejection Appeal': 'Claim Rejection Appeal',
  'Policy Cancellation': 'Policy Cancellation',
  'Endorsement Request': 'Endorsement Request'
};

const AdminComplaints = () => {
  const [complaints, setComplaints] = useState([]);
  const [filteredComplaints, setFilteredComplaints] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedComplaint, setSelectedComplaint] = useState(null);
  const [reply, setReply] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [isReplying, setIsReplying] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [showAnalytics, setShowAnalytics] = useState(false);
  
  // Advanced table features
  const [sortField, setSortField] = useState('createdAt');
  const [sortDirection, setSortDirection] = useState('desc');
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);
  const [selectedComplaints, setSelectedComplaints] = useState([]);
  const [dateRange, setDateRange] = useState({ start: '', end: '' });

  
  const navigate = useNavigate();

  useEffect(() => {
    fetchComplaints();
  }, []);

  useEffect(() => {
    filterAndSortComplaints();
  }, [complaints, searchTerm, statusFilter, categoryFilter, sortField, sortDirection, dateRange]);

  const fetchComplaints = async () => {
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/admin/complaints`, { 
        headers: getAuthHeaders() 
      });
      const body = await res.json();
      
      if (!res.ok) {
        throw new Error(body?.error_msg || body?.message || res.statusText);
      }
      
      setComplaints(body.data?.complaints || []);
    } catch (err) {
      console.error('Failed to load complaints', err);
      setError(err.message || 'Failed to load complaints');
    } finally {
      setLoading(false);
    }
  };

  const filterAndSortComplaints = () => {
    let filtered = [...complaints];

    // Search filter
    if (searchTerm) {
      filtered = filtered.filter(complaint =>
        complaint.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
        complaint.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (complaint.user?.fullName || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
        (complaint.user?.email || '').toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    // Status filter
    if (statusFilter !== 'all') {
      filtered = filtered.filter(complaint => complaint.status === statusFilter);
    }

    // Category filter
    if (categoryFilter !== 'all') {
      filtered = filtered.filter(complaint => complaint.complaintType === categoryFilter);
    }

    // Date range filter
    if (dateRange.start) {
      filtered = filtered.filter(complaint => 
        new Date(complaint.createdAt) >= new Date(dateRange.start)
      );
    }
    if (dateRange.end) {
      filtered = filtered.filter(complaint => 
        new Date(complaint.createdAt) <= new Date(dateRange.end)
      );
    }



    // Sorting
    filtered.sort((a, b) => {
      let aValue = a[sortField];
      let bValue = b[sortField];

      // Handle nested properties
      if (sortField === 'customerName') {
        aValue = a.user?.fullName || a.customer?.fullName || '';
        bValue = b.user?.fullName || b.customer?.fullName || '';
      } else if (sortField === 'responseCount') {
        aValue = a.responses?.length || 0;
        bValue = b.responses?.length || 0;
      }

      // Handle dates
      if (sortField === 'createdAt' || sortField === 'updatedAt') {
        aValue = new Date(aValue);
        bValue = new Date(bValue);
      }

      if (aValue < bValue) return sortDirection === 'asc' ? -1 : 1;
      if (aValue > bValue) return sortDirection === 'asc' ? 1 : -1;
      return 0;
    });

    setFilteredComplaints(filtered);
    setCurrentPage(1); // Reset to first page when filtering
  };

  const handleSort = (field) => {
    if (sortField === field) {
      setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortDirection('asc');
    }
  };

  const getSortIcon = (field) => {
    if (sortField !== field) return <FaSort className="opacity-50" />;
    return sortDirection === 'asc' ? <FaSortUp /> : <FaSortDown />;
  };

  const handleSelectComplaint = (complaintId) => {
    setSelectedComplaints(prev => {
      if (prev.includes(complaintId)) {
        return prev.filter(id => id !== complaintId);
      } else {
        return [...prev, complaintId];
      }
    });
  };

  const handleSelectAll = () => {
    const currentPageComplaints = getCurrentPageComplaints().map(c => c._id);
    if (selectedComplaints.length === currentPageComplaints.length) {
      setSelectedComplaints([]);
    } else {
      setSelectedComplaints(currentPageComplaints);
    }
  };

  const handleBulkStatusUpdate = async (newStatus) => {
    try {
      const promises = selectedComplaints.map(id => 
        fetch(`${API_BASE}/admin/complaints/${id}/status`, {
          method: 'PATCH',
          headers: {
            ...getAuthHeaders(),
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({ status: newStatus })
        })
      );

      await Promise.all(promises);
      
      setComplaints(prev => prev.map(c => 
        selectedComplaints.includes(c._id) ? { ...c, status: newStatus } : c
      ));
      
      setSelectedComplaints([]);
      setSuccess(`Updated ${selectedComplaints.length} complaints to ${newStatus}`);
      setTimeout(() => setSuccess(''), 3000);
    } catch (err) {
      setError('Failed to update complaints');
    }
  };

  const exportComplaints = async () => {
    try {
      const response = await fetch(`${API_BASE}/admin/complaints/export`, {
        headers: getAuthHeaders()
      });
      
      if (!response.ok) throw new Error('Export failed');
      
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `complaints-export-${new Date().toISOString().split('T')[0]}.csv`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
      
      setSuccess('Complaints exported successfully');
      setTimeout(() => setSuccess(''), 3000);
    } catch (err) {
      setError('Failed to export complaints');
    }
  };

  const getCurrentPageComplaints = () => {
    const startIndex = (currentPage - 1) * itemsPerPage;
    const endIndex = startIndex + itemsPerPage;
    return filteredComplaints.slice(startIndex, endIndex);
  };

  const getTotalPages = () => {
    return Math.ceil(filteredComplaints.length / itemsPerPage);
  };



  const openComplaintDetail = (complaint) => {
    setSelectedComplaint(complaint);
    setReply('');
    setError('');
    setSuccess('');
  };

  const closeComplaintDetail = () => {
    setSelectedComplaint(null);
    setReply('');
    setError('');
    setSuccess('');
  };

  const submitReply = async () => {
    // Enhanced validation for professional responses
    if (!reply.trim()) {
      setError('Response message is required');
      return;
    }

    if (reply.trim().length < 20) {
      setError('Response must be at least 20 characters for professionalism');
      return;
    }

    if (reply.trim().length > 2000) {
      setError('Response must not exceed 2000 characters');
      return;
    }

    // Check for professional language (basic validation)
    const unprofessionalWords = ['stupid', 'dumb', 'idiot', 'whatever', 'lol', 'lmao'];
    const hasUnprofessionalContent = unprofessionalWords.some(word => 
      reply.toLowerCase().includes(word.toLowerCase())
    );

    if (hasUnprofessionalContent) {
      setError('Please ensure your response maintains a professional tone');
      return;
    }

    setIsReplying(true);
    setError('');

    try {
      const res = await fetch(`${API_BASE}/admin/complaints/${selectedComplaint._id}/reply`, {
        method: 'POST',
        headers: {
          ...getAuthHeaders(),
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ 
          message: reply.trim(),
          timestamp: new Date().toISOString(),
          adminId: JSON.parse(localStorage.getItem('user') || '{}')._id
        })
      });
      
      const body = await res.json();
      
      if (!res.ok) {
        throw new Error(body?.error_msg || body?.message || res.statusText);
      }

      // Update complaints list
      setComplaints(prev => prev.map(c => 
        c._id === selectedComplaint._id ? body.data.complaint : c
      ));
      
      setSelectedComplaint(body.data.complaint);
      setReply('');
      setSuccess('Professional response sent successfully to customer');

      setTimeout(() => setSuccess(''), 5000);
    } catch (err) {
      console.error('Reply failed', err);
      setError(err.message || 'Failed to send response. Please try again.');
    } finally {
      setIsReplying(false);
    }
  };

  const updateComplaintStatus = async (complaintId, newStatus) => {
    try {
      const res = await fetch(`${API_BASE}/admin/complaints/${complaintId}/status`, {
        method: 'PATCH',
        headers: {
          ...getAuthHeaders(),
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ status: newStatus })
      });
      
      const body = await res.json();
      
      if (!res.ok) {
        throw new Error(body?.error_msg || body?.message || res.statusText);
      }

      // Update complaints list
      setComplaints(prev => prev.map(c => 
        c._id === complaintId ? { ...c, status: newStatus } : c
      ));
      
      if (selectedComplaint && selectedComplaint._id === complaintId) {
        setSelectedComplaint(prev => ({ ...prev, status: newStatus }));
      }

      setSuccess(`Complaint status updated to ${newStatus}`);
      setTimeout(() => setSuccess(''), 3000);
    } catch (err) {
      console.error('Status update failed', err);
      setError(err.message || 'Failed to update status');
    }
  };

  const getComplaintStats = () => {
    const stats = {
      total: complaints.length,
      pending: complaints.filter(c => c.status === 'pending').length,
      resolved: complaints.filter(c => c.status === 'resolved').length
    };
    return stats;
  };

  const stats = getComplaintStats();

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <FaSpinner className="animate-spin text-4xl text-blue-600 mx-auto mb-4" />
          <p className="text-gray-600">Loading complaints...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-6">
            <div>
              <h1 className="text-3xl font-bold text-gray-900">Advanced Complaint Management</h1>
              <p className="text-gray-600 mt-1">Comprehensive complaint tracking and analytics</p>
            </div>
            {/* Header actions removed per request */}
            <div />
          </div>
        </div>
      </div>

      {/* Analytics Dashboard */}
      {showAnalytics && (
        <div className="bg-gray-50 border-b">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
            <ComplaintAnalyticsDashboard />
          </div>
        </div>
      )}

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Statistics Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <div className="bg-white rounded-lg shadow-sm p-6 border">
            <div className="flex items-center">
              <div className="p-3 rounded-full bg-blue-100">
                <FaFileAlt className="h-6 w-6 text-blue-600" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">Total Complaints</p>
                <p className="text-2xl font-bold text-gray-900">{stats.total}</p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow-sm p-6 border">
            <div className="flex items-center">
              <div className="p-3 rounded-full bg-yellow-100">
                <FaClock className="h-6 w-6 text-yellow-600" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">Pending</p>
                <p className="text-2xl font-bold text-gray-900">{stats.pending}</p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow-sm p-6 border">
            <div className="flex items-center">
              <div className="p-3 rounded-full bg-green-100">
                <FaCheckCircle className="h-6 w-6 text-green-600" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">Resolved</p>
                <p className="text-2xl font-bold text-gray-900">{stats.resolved}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Advanced Filters and Search */}
        <div className="bg-white rounded-lg shadow-sm border mb-6">
          <div className="p-6">
            {/* Search Bar */}
            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between space-y-4 lg:space-y-0 mb-4">
              <div className="relative flex-1 max-w-md">
                <FaSearch className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
                <input
                  type="text"
                  placeholder="Search complaints, customers, or content..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                />
              </div>

              {/* Items per page */}
              <div className="flex items-center space-x-2">
                <span className="text-sm text-gray-600">Show:</span>
                <select
                  value={itemsPerPage}
                  onChange={(e) => setItemsPerPage(Number(e.target.value))}
                  className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                >
                  <option value={10}>10</option>
                  <option value={25}>25</option>
                  <option value={50}>50</option>
                  <option value={100}>100</option>
                </select>
                <span className="text-sm text-gray-600">per page</span>
              </div>
            </div>

            {/* Advanced Filters */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              >
                <option value="all">All Status</option>
                <option value="pending">Pending</option>
                <option value="resolved">Resolved</option>
                <option value="closed">Closed</option>
              </select>

              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              >
                <option value="all">All Categories</option>
                {Object.entries(categoryLabels).map(([key, label]) => (
                  <option key={key} value={key}>{label}</option>
                ))}
              </select>



              <input
                type="date"
                value={dateRange.start}
                onChange={(e) => setDateRange(prev => ({ ...prev, start: e.target.value }))}
                className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                placeholder="Start Date"
              />

              <input
                type="date"
                value={dateRange.end}
                onChange={(e) => setDateRange(prev => ({ ...prev, end: e.target.value }))}
                className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                placeholder="End Date"
              />
            </div>

            {/* Results Summary */}
            <div className="flex items-center justify-between mt-4 pt-4 border-t border-gray-200">
              <div className="text-sm text-gray-600">
                Showing {getCurrentPageComplaints().length} of {filteredComplaints.length} complaints
                {filteredComplaints.length !== complaints.length && (
                  <span> (filtered from {complaints.length} total)</span>
                )}
              </div>
              
              {/* Clear Filters */}
              {(searchTerm || statusFilter !== 'all' || categoryFilter !== 'all' || dateRange.start || dateRange.end) && (
                <button
                  onClick={() => {
                    setSearchTerm('');
                    setStatusFilter('all');
                    setCategoryFilter('all');
                    setDateRange({ start: '', end: '' });
                  }}
                  className="text-sm text-blue-600 hover:text-blue-800 font-medium"
                >
                  Clear All Filters
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Error/Success Messages */}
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

        {/* Bulk Actions */}
        {selectedComplaints.length > 0 && (
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-4">
                <span className="text-sm font-medium text-blue-900">
                  {selectedComplaints.length} complaint{selectedComplaints.length > 1 ? 's' : ''} selected
                </span>
                <div className="flex items-center space-x-2">
                  <button
                    onClick={() => handleBulkStatusUpdate('in-progress')}
                    className="bg-yellow-600 text-white px-3 py-1 rounded text-sm hover:bg-yellow-700 transition-colors"
                  >
                    Mark In Progress
                  </button>
                  <button
                    onClick={() => handleBulkStatusUpdate('resolved')}
                    className="bg-green-600 text-white px-3 py-1 rounded text-sm hover:bg-green-700 transition-colors"
                  >
                    Mark Resolved
                  </button>
                  <button
                    onClick={() => handleBulkStatusUpdate('closed')}
                    className="bg-gray-600 text-white px-3 py-1 rounded text-sm hover:bg-gray-700 transition-colors"
                  >
                    Close
                  </button>
                </div>
              </div>
              <button
                onClick={() => setSelectedComplaints([])}
                className="text-blue-600 hover:text-blue-800 text-sm font-medium"
              >
                Clear Selection
              </button>
            </div>
          </div>
        )}

        {/* Advanced Complaints Table */}
        <div className="bg-white rounded-lg shadow-sm border overflow-hidden">
          {filteredComplaints.length === 0 ? (
            <div className="p-12 text-center">
              <FaFileAlt className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">No complaints found</h3>
              <p className="text-gray-600">
                {searchTerm || statusFilter !== 'all' || categoryFilter !== 'all'
                  ? 'Try adjusting your search or filters'
                  : 'No complaints have been submitted yet'
                }
              </p>
            </div>
          ) : (
            <>
              <div className="complaints-table-container overflow-x-auto">
                <table className="complaints-table min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-6 py-3 text-left">
                        <input
                          type="checkbox"
                          checked={selectedComplaints.length === getCurrentPageComplaints().length && getCurrentPageComplaints().length > 0}
                          onChange={handleSelectAll}
                          className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                        />
                      </th>
                      <th 
                        className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100"
                        onClick={() => handleSort('title')}
                      >
                        <div className="flex items-center space-x-1">
                          <span>Complaint Details</span>
                          {getSortIcon('title')}
                        </div>
                      </th>
                      <th 
                        className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100"
                        onClick={() => handleSort('customerName')}
                      >
                        <div className="flex items-center space-x-1">
                          <span>Customer</span>
                          {getSortIcon('customerName')}
                        </div>
                      </th>
                      <th 
                        className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100"
                        onClick={() => handleSort('complaintType')}
                      >
                        <div className="flex items-center space-x-1">
                          <span>Category</span>
                          {getSortIcon('complaintType')}
                        </div>
                      </th>

                      <th 
                        className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100"
                        onClick={() => handleSort('status')}
                      >
                        <div className="flex items-center space-x-1">
                          <span>Status</span>
                          {getSortIcon('status')}
                        </div>
                      </th>
                      <th 
                        className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100"
                        onClick={() => handleSort('createdAt')}
                      >
                        <div className="flex items-center space-x-1">
                          <span>Date</span>
                          {getSortIcon('createdAt')}
                        </div>
                      </th>
                      <th 
                        className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100"
                        onClick={() => handleSort('responseCount')}
                      >
                        <div className="flex items-center justify-center space-x-1">
                          <span>Responses</span>
                          {getSortIcon('responseCount')}
                        </div>
                      </th>
                      <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider actions-column">
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {getCurrentPageComplaints().map((complaint) => {
                      return (
                        <tr key={complaint._id} className="hover:bg-gray-50 transition-colors">
                          <td className="px-6 py-4">
                            <input
                              type="checkbox"
                              checked={selectedComplaints.includes(complaint._id)}
                              onChange={() => handleSelectComplaint(complaint._id)}
                              className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                            />
                          </td>
                          <td className="px-6 py-4">
                            <div className="max-w-sm">
                              <div className="complaint-title text-sm font-medium text-gray-900 mb-1">
                                {complaint.title}
                              </div>
                              <div className="complaint-description text-sm text-gray-500">
                                {complaint.description.length > 100 
                                  ? `${complaint.description.substring(0, 100)}...`
                                  : complaint.description
                                }
                              </div>
                            </div>
                          </td>
                          <td className="px-6 py-4 customer-info">
                            <div className="text-sm font-medium text-gray-900">
                              {complaint.user?.fullName || complaint.customer?.fullName || 'Unknown'}
                            </div>
                            <div className="text-sm text-gray-500 truncate">
                              {complaint.user?.email || complaint.customer?.email || 'No email'}
                            </div>
                          </td>
                          <td className="px-6 py-4">
                            <span className="inline-flex px-2 py-1 text-xs font-medium bg-gray-100 text-gray-800 rounded-full">
                              {categoryLabels[complaint.complaintType] || complaint.complaintType}
                            </span>
                          </td>

                          <td className="px-6 py-4">
                            <span className={`inline-flex px-2 py-1 text-xs font-medium rounded-full border ${statusColors[complaint.status] || statusColors.pending}`}>
                              {complaint.status.replace('-', ' ').toUpperCase()}
                            </span>
                          </td>
                          <td className="px-6 py-4 text-sm text-gray-500">
                            <div>{new Date(complaint.createdAt).toLocaleDateString()}</div>
                            <div className="text-xs text-gray-400">
                              {new Date(complaint.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                            </div>
                          </td>
                          <td className="px-6 py-4 text-center">
                            <span className="inline-flex items-center justify-center w-6 h-6 text-xs font-medium bg-blue-100 text-blue-800 rounded-full">
                              {complaint.responses?.length || 0}
                            </span>
                          </td>
                          <td className="px-6 py-4">
                            <div className="flex items-center justify-center space-x-2">
                              <button
                                onClick={() => openComplaintDetail(complaint)}
                                className="action-button text-blue-600 hover:text-blue-900 p-2 rounded"
                                title="View Details"
                              >
                                <FaEye className="w-4 h-4" />
                              </button>
                              {complaint.status === 'pending' && (
                                <button
                                  onClick={() => updateComplaintStatus(complaint._id, 'in-progress')}
                                  className="action-button text-yellow-600 hover:text-yellow-900 p-2 rounded"
                                  title="Mark as In Progress"
                                >
                                  <FaClock className="w-4 h-4" />
                                </button>
                              )}
                              {complaint.status === 'in-progress' && (
                                <button
                                  onClick={() => updateComplaintStatus(complaint._id, 'resolved')}
                                  className="action-button text-green-600 hover:text-green-900 p-2 rounded"
                                  title="Mark as Resolved"
                                >
                                  <FaCheckCircle className="w-4 h-4" />
                                </button>
                              )}
                              <button
                                onClick={() => openComplaintDetail(complaint)}
                                className="action-button text-gray-600 hover:text-gray-900 p-2 rounded"
                                title="Reply"
                              >
                                <FaReply className="w-4 h-4" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Pagination */}
              <div className="bg-white px-4 py-3 flex items-center justify-between border-t border-gray-200 sm:px-6">
                <div className="flex-1 flex justify-between sm:hidden">
                  <button
                    onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
                    disabled={currentPage === 1}
                    className="relative inline-flex items-center px-4 py-2 border border-gray-300 text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    Previous
                  </button>
                  <button
                    onClick={() => setCurrentPage(Math.min(getTotalPages(), currentPage + 1))}
                    disabled={currentPage === getTotalPages()}
                    className="ml-3 relative inline-flex items-center px-4 py-2 border border-gray-300 text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    Next
                  </button>
                </div>
                <div className="hidden sm:flex-1 sm:flex sm:items-center sm:justify-between">
                  <div>
                    <p className="text-sm text-gray-700">
                      Showing{' '}
                      <span className="font-medium">{(currentPage - 1) * itemsPerPage + 1}</span>
                      {' '}to{' '}
                      <span className="font-medium">
                        {Math.min(currentPage * itemsPerPage, filteredComplaints.length)}
                      </span>
                      {' '}of{' '}
                      <span className="font-medium">{filteredComplaints.length}</span>
                      {' '}results
                    </p>
                  </div>
                  <div>
                    <nav className="relative z-0 inline-flex rounded-md shadow-sm -space-x-px" aria-label="Pagination">
                      <button
                        onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
                        disabled={currentPage === 1}
                        className="relative inline-flex items-center px-2 py-2 rounded-l-md border border-gray-300 bg-white text-sm font-medium text-gray-500 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        <FaChevronLeft className="h-5 w-5" />
                      </button>
                      
                      {/* Page Numbers */}
                      {Array.from({ length: Math.min(5, getTotalPages()) }, (_, i) => {
                        const pageNum = Math.max(1, Math.min(getTotalPages() - 4, currentPage - 2)) + i;
                        if (pageNum <= getTotalPages()) {
                          return (
                            <button
                              key={pageNum}
                              onClick={() => setCurrentPage(pageNum)}
                              className={`relative inline-flex items-center px-4 py-2 border text-sm font-medium ${
                                currentPage === pageNum
                                  ? 'z-10 bg-blue-50 border-blue-500 text-blue-600'
                                  : 'bg-white border-gray-300 text-gray-500 hover:bg-gray-50'
                              }`}
                            >
                              {pageNum}
                            </button>
                          );
                        }
                        return null;
                      })}
                      
                      <button
                        onClick={() => setCurrentPage(Math.min(getTotalPages(), currentPage + 1))}
                        disabled={currentPage === getTotalPages()}
                        className="relative inline-flex items-center px-2 py-2 rounded-r-md border border-gray-300 bg-white text-sm font-medium text-gray-500 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        <FaChevronRight className="h-5 w-5" />
                      </button>
                    </nav>
                  </div>
                </div>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Complaint Detail Modal */}
      {selectedComplaint && (
        <div className="fixed inset-0 z-50 bg-black bg-opacity-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl w-full max-w-4xl max-h-[90vh] overflow-hidden">
            {/* Modal Header */}
            <div className="bg-gradient-to-r from-blue-600 to-blue-700 px-6 py-4">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-xl font-bold text-white">{selectedComplaint.title}</h2>
                  <div className="flex items-center space-x-4 text-blue-100 text-sm mt-1">
                    <span>{categoryLabels[selectedComplaint.complaintType] || selectedComplaint.complaintType}</span>
                    <span>•</span>
                    <span>{new Date(selectedComplaint.createdAt).toLocaleString()}</span>
                    <span>•</span>
                    <span className={`px-2 py-1 rounded-full text-xs font-medium ${statusColors[selectedComplaint.status] || statusColors.pending}`}>
                      {selectedComplaint.status.replace('-', ' ').toUpperCase()}
                    </span>
                  </div>
                </div>
                <button
                  onClick={closeComplaintDetail}
                  className="text-white hover:text-gray-200 p-2"
                >
                  <FaTimes className="h-6 w-6" />
                </button>
              </div>
            </div>

            <div className="overflow-y-auto max-h-[calc(90vh-120px)]">
              <div className="p-6">
                {/* Customer Information */}
                <div className="bg-gray-50 rounded-lg p-4 mb-6">
                  <h3 className="font-semibold text-gray-900 mb-3">Customer Information</h3>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="flex items-center space-x-2">
                      <FaUser className="text-gray-400" />
                      <div>
                        <p className="text-xs text-gray-500">Name</p>
                        <p className="font-medium text-gray-900">
                          {selectedComplaint.user?.fullName || selectedComplaint.customer?.fullName || 'Not provided'}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center space-x-2">
                      <FaEnvelope className="text-gray-400" />
                      <div>
                        <p className="text-xs text-gray-500">Email</p>
                        <p className="font-medium text-gray-900">
                          {selectedComplaint.user?.email || selectedComplaint.customer?.email || 'Not provided'}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center space-x-2">
                      <FaPhone className="text-gray-400" />
                      <div>
                        <p className="text-xs text-gray-500">Phone</p>
                        <p className="font-medium text-gray-900">
                          {selectedComplaint.user?.phone || selectedComplaint.customer?.phone || 'Not provided'}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Complaint Description */}
                <div className="mb-6">
                  <h3 className="font-semibold text-gray-900 mb-3">Complaint Details</h3>
                  <div className="bg-white border rounded-lg p-4">
                    <p className="text-gray-700 whitespace-pre-wrap leading-relaxed">
                      {selectedComplaint.description}
                    </p>
                  </div>
                </div>

                {/* Responses */}
                <div className="mb-6">
                  <h3 className="font-semibold text-gray-900 mb-3">Response History</h3>
                  {selectedComplaint.responses && selectedComplaint.responses.length > 0 ? (
                    <div className="space-y-3">
                      {selectedComplaint.responses.map((response, index) => (
                        <div key={index} className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                          <div className="flex items-center justify-between mb-2">
                            <span className="text-sm font-medium text-blue-900">Admin Response</span>
                            <span className="text-xs text-blue-600">
                              {new Date(response.timestamp).toLocaleString()}
                            </span>
                          </div>
                          <p className="text-gray-700">{response.message}</p>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="text-center py-8 text-gray-500">
                      <FaReply className="h-8 w-8 mx-auto mb-2 text-gray-400" />
                      <p>No responses yet</p>
                    </div>
                  )}
                </div>

                {/* Reply Section - Professional Enhancement */}
                <div className="border-t border-gray-200 pt-6">
                  <div className="bg-gradient-to-r from-blue-50 to-indigo-50 rounded-lg p-6 mb-6">
                    <h3 className="text-lg font-semibold text-gray-900 mb-2 flex items-center">
                      <FaReply className="mr-2 text-blue-600" />
                      Administrative Response
                    </h3>
                    <p className="text-sm text-gray-600">
                      Provide a professional response to address the customer's concerns. Your response will be sent via their preferred contact method.
                    </p>
                  </div>

                  <div className="space-y-6">
                    {/* Response Template Selector */}
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Quick Response Templates (Optional)
                      </label>
                      <select
                        onChange={(e) => {
                          if (e.target.value) {
                            setReply(e.target.value);
                          }
                        }}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-sm"
                      >
                        <option value="">Select a template...</option>
                        <option value="Thank you for contacting us. We have received your complaint and are currently reviewing the details. We will provide a comprehensive response within 24-48 hours.">
                          Acknowledgment Template
                        </option>
                        <option value="We sincerely apologize for the inconvenience you have experienced. We take all customer concerns seriously and are committed to resolving this matter promptly.">
                          Apology Template
                        </option>
                        <option value="After reviewing your case, we have identified the issue and have taken the necessary steps to resolve it. Please find the details of our resolution below.">
                          Resolution Template
                        </option>
                        <option value="We have escalated your concern to our specialized team for further investigation. You can expect an update within 2-3 business days.">
                          Escalation Template
                        </option>
                      </select>
                    </div>

                    {/* Response Text Area */}
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Response Message *
                      </label>
                      <div className="relative">
                        <textarea
                          value={reply}
                          onChange={(e) => setReply(e.target.value)}
                          placeholder="Compose a professional response addressing the customer's concerns..."
                          className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 resize-none transition-colors"
                          rows={6}
                          maxLength={2000}
                        />
                        <div className="absolute bottom-3 right-3 text-xs text-gray-400">
                          {reply.length}/2000 characters
                        </div>
                      </div>
                      {reply.length < 20 && reply.length > 0 && (
                        <p className="mt-1 text-sm text-amber-600 flex items-center">
                          <FaExclamationTriangle className="mr-1" />
                          Response should be at least 20 characters for professionalism
                        </p>
                      )}
                    </div>

                    {/* Response Guidelines */}
                    <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                      <h4 className="text-sm font-medium text-blue-900 mb-2">Response Guidelines:</h4>
                      <ul className="text-xs text-blue-800 space-y-1">
                        <li>• Be professional, empathetic, and solution-focused</li>
                        <li>• Acknowledge the customer's concerns specifically</li>
                        <li>• Provide clear next steps or resolution details</li>
                        <li>• Include timeline expectations when applicable</li>
                        <li>• Maintain a helpful and respectful tone throughout</li>
                      </ul>
                    </div>

                    {/* Action Buttons */}
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pt-4 border-t border-gray-200">
                      {/* Status Update Actions */}
                      <div className="flex flex-wrap gap-2">
                        {selectedComplaint.status === 'pending' && (
                          <button
                            onClick={() => updateComplaintStatus(selectedComplaint._id, 'in-progress')}
                            className="bg-amber-600 text-white px-4 py-2 rounded-lg hover:bg-amber-700 transition-colors flex items-center space-x-2 text-sm font-medium"
                          >
                            <FaClock className="text-sm" />
                            <span>Mark In Progress</span>
                          </button>
                        )}
                        {selectedComplaint.status === 'in-progress' && (
                          <button
                            onClick={() => updateComplaintStatus(selectedComplaint._id, 'resolved')}
                            className="bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 transition-colors flex items-center space-x-2 text-sm font-medium"
                          >
                            <FaCheckCircle className="text-sm" />
                            <span>Mark Resolved</span>
                          </button>
                        )}
                        {selectedComplaint.status !== 'closed' && (
                          <button
                            onClick={() => updateComplaintStatus(selectedComplaint._id, 'closed')}
                            className="bg-gray-600 text-white px-4 py-2 rounded-lg hover:bg-gray-700 transition-colors flex items-center space-x-2 text-sm font-medium"
                          >
                            <FaTimes className="text-sm" />
                            <span>Close Case</span>
                          </button>
                        )}
                      </div>
                      
                      {/* Primary Actions */}
                      <div className="flex space-x-3">
                        <button
                          onClick={closeComplaintDetail}
                          className="bg-gray-100 text-gray-700 px-6 py-2 rounded-lg hover:bg-gray-200 transition-colors font-medium"
                        >
                          Cancel
                        </button>
                        <button
                          onClick={submitReply}
                          disabled={isReplying || !reply.trim() || reply.length < 20}
                          className="bg-blue-600 text-white px-6 py-2 rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center space-x-2 font-medium"
                        >
                          {isReplying ? (
                            <>
                              <FaSpinner className="animate-spin text-sm" />
                              <span>Sending Response...</span>
                            </>
                          ) : (
                            <>
                              <FaPaperPlane className="text-sm" />
                              <span>Send Professional Response</span>
                            </>
                          )}
                        </button>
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
  );
};

export default AdminComplaints;
