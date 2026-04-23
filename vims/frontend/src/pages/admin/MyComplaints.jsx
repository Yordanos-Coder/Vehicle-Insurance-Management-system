import React, { useState, useEffect } from 'react';
import { 
  FaEye, 
  FaReply, 
  FaClock, 
  FaCheckCircle, 
  FaExclamationTriangle,
  FaUser,
  FaCalendarAlt,
  FaComments,
  FaFileAlt,
  FaSearch,
  FaFilter,
  FaPlus,
  FaSpinner,
  FaTimes,
  FaPaperPlane
} from 'react-icons/fa';
import { useNavigate } from 'react-router-dom';
import api from '../../api';

const statusColors = {
  pending: 'bg-yellow-100 text-yellow-800 border-yellow-200',
  'in-progress': 'bg-blue-100 text-blue-800 border-blue-200',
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

const MyComplaints = () => {
  const [complaints, setComplaints] = useState([]);
  const [filteredComplaints, setFilteredComplaints] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedComplaint, setSelectedComplaint] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [customerReply, setCustomerReply] = useState('');
  const [isReplying, setIsReplying] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    fetchComplaints();
  }, []);

  useEffect(() => {
    filterComplaints();
  }, [complaints, searchTerm, statusFilter]);

  const fetchComplaints = async () => {
    setLoading(true);
    try {
      const response = await api.get('/customers/complaints');
      setComplaints(response.data.data.complaints || []);
    } catch (error) {
      console.error('Failed to fetch complaints:', error);
      setError('Failed to load your complaints');
    } finally {
      setLoading(false);
    }
  };

  const filterComplaints = () => {
    let filtered = complaints;

    if (searchTerm) {
      filtered = filtered.filter(complaint =>
        complaint.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
        complaint.description.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    if (statusFilter !== 'all') {
      filtered = filtered.filter(complaint => complaint.status === statusFilter);
    }

    setFilteredComplaints(filtered);
  };
  const openComplaintDetail = (complaint) => {
    setSelectedComplaint(complaint);
    setShowDetailModal(true);
    setCustomerReply('');
    setError('');
    setSuccess('');
  };

  const closeComplaintDetail = () => {
    setShowDetailModal(false);
    setSelectedComplaint(null);
    setCustomerReply('');
    setError('');
    setSuccess('');
  };

  const submitCustomerReply = async () => {
    if (!customerReply.trim()) {
      setError('Please enter your reply');
      return;
    }

    setIsReplying(true);
    setError('');

    try {
      const response = await api.post(`/customers/complaints/${selectedComplaint._id}/reply`, {
        message: customerReply.trim()
      });

      // Update the complaint with new reply
      const updatedComplaint = response.data.data.complaint;
      setComplaints(prev => prev.map(c => 
        c._id === selectedComplaint._id ? updatedComplaint : c
      ));
      
      setSelectedComplaint(updatedComplaint);
      setCustomerReply('');
      setSuccess('Your reply has been sent successfully');

      setTimeout(() => setSuccess(''), 3000);
    } catch (error) {
      console.error('Failed to send reply:', error);
      setError(error.response?.data?.error_msg || 'Failed to send reply');
    } finally {
      setIsReplying(false);
    }
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case 'pending':
        return <FaClock className="text-yellow-600" />;
      case 'in-progress':
        return <FaSpinner className="text-blue-600" />;
      case 'resolved':
        return <FaCheckCircle className="text-green-600" />;
      case 'closed':
        return <FaCheckCircle className="text-gray-600" />;
      default:
        return <FaExclamationTriangle className="text-gray-600" />;
    }
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <FaSpinner className="animate-spin text-4xl text-blue-600 mx-auto mb-4" />
          <p className="text-gray-600">Loading your complaints...</p>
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
              <h1 className="text-3xl font-bold text-gray-900">My Complaints</h1>
              <p className="text-gray-600 mt-1">Track and manage your submitted complaints</p>
            </div>
            <button
              onClick={() => navigate('/customer/complaints/new')}
              className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-lg font-medium transition-colors flex items-center space-x-2"
            >
              <FaPlus />
              <span>New Complaint</span>
            </button>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Statistics Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <div className="bg-white rounded-lg shadow-sm p-6 border">
            <div className="flex items-center">
              <div className="p-3 rounded-full bg-blue-100">
                <FaFileAlt className="h-6 w-6 text-blue-600" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">Total</p>
                <p className="text-2xl font-bold text-gray-900">{complaints.length}</p>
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
                <p className="text-2xl font-bold text-gray-900">
                  {complaints.filter(c => c.status === 'pending').length}
                </p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow-sm p-6 border">
            <div className="flex items-center">
              <div className="p-3 rounded-full bg-blue-100">
                <FaSpinner className="h-6 w-6 text-blue-600" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">In Progress</p>
                <p className="text-2xl font-bold text-gray-900">
                  {complaints.filter(c => c.status === 'in-progress').length}
                </p>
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
                <p className="text-2xl font-bold text-gray-900">
                  {complaints.filter(c => c.status === 'resolved').length}
                </p>
              </div>
            </div>
          </div>
        </div>
        {/* Search and Filter */}
        <div className="bg-white rounded-lg shadow-sm border mb-6">
          <div className="p-6">
            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between space-y-4 lg:space-y-0">
              <div className="relative flex-1 max-w-md">
                <FaSearch className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
                <input
                  type="text"
                  placeholder="Search complaints..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                />
              </div>

              <div className="flex items-center space-x-4">
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                >
                  <option value="all">All Status</option>
                  <option value="pending">Pending</option>
                  <option value="in-progress">In Progress</option>
                  <option value="resolved">Resolved</option>
                  <option value="closed">Closed</option>
                </select>
              </div>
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

        {/* Complaints List */}
        {filteredComplaints.length === 0 ? (
          <div className="bg-white rounded-lg shadow-sm border p-12 text-center">
            <FaFileAlt className="h-12 w-12 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">No complaints found</h3>
            <p className="text-gray-600 mb-6">
              {searchTerm || statusFilter !== 'all'
                ? 'Try adjusting your search or filters'
                : "You haven't submitted any complaints yet"
              }
            </p>
            {!searchTerm && statusFilter === 'all' && (
              <button
                onClick={() => navigate('/customer/complaints/new')}
                className="bg-blue-600 text-white px-6 py-3 rounded-lg hover:bg-blue-700 font-medium"
              >
                Submit Your First Complaint
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6">
            {filteredComplaints.map(complaint => (
              <div key={complaint._id} className="bg-white rounded-lg shadow-sm border hover:shadow-md transition-shadow">
                <div className="p-6">
                  {/* Header */}
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex-1">
                      <h3 className="text-lg font-semibold text-gray-900 mb-2 line-clamp-2">
                        {complaint.title}
                      </h3>
                      <div className="flex items-center space-x-2 text-sm text-gray-500 mb-2">
                        <span className="bg-gray-100 px-2 py-1 rounded-full">
                          {categoryLabels[complaint.complaintType] || complaint.complaintType}
                        </span>
                        <span>•</span>
                        <span className="flex items-center">
                          <FaCalendarAlt className="mr-1" />
                          {formatDate(complaint.createdAt)}
                        </span>
                      </div>
                    </div>
                    <div className="flex items-center space-x-2">
                      {getStatusIcon(complaint.status)}
                      <span className={`px-3 py-1 rounded-full text-xs font-medium border ${statusColors[complaint.status] || statusColors.pending}`}>
                        {complaint.status.replace('-', ' ').toUpperCase()}
                      </span>
                    </div>
                  </div>

                  {/* Description Preview */}
                  <p className="text-gray-700 text-sm mb-4 line-clamp-3">
                    {complaint.description}
                  </p>

                  {/* Response Count */}
                  <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center space-x-4 text-sm text-gray-600">
                      <span className="flex items-center">
                        <FaComments className="mr-1" />
                        {complaint.responses?.length || 0} replies
                      </span>
                      {complaint.lastResponseAt && (
                        <span className="flex items-center">
                          <FaClock className="mr-1" />
                          Last reply: {formatDate(complaint.lastResponseAt)}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* New Reply Indicator */}
                  {complaint.responses?.some(r => !r.readByCustomer) && (
                    <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 mb-4">
                      <div className="flex items-center">
                        <FaReply className="text-blue-600 mr-2" />
                        <span className="text-blue-800 text-sm font-medium">New reply from admin</span>
                      </div>
                    </div>
                  )}

                  {/* Actions */}
                  <div className="flex space-x-2">
                    <button
                      onClick={() => openComplaintDetail(complaint)}
                      className="flex-1 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors flex items-center justify-center space-x-2"
                    >
                      <FaEye />
                      <span>View Details</span>
                    </button>
                    {complaint.status !== 'closed' && complaint.status !== 'resolved' && (
                      <button
                        onClick={() => openComplaintDetail(complaint)}
                        className="bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 transition-colors"
                        title="Reply"
                      >
                        <FaReply />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
      {/* Complaint Detail Modal */}
      {showDetailModal && selectedComplaint && (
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
                    <span>{formatDate(selectedComplaint.createdAt)}</span>
                    <span>•</span>
                    <div className="flex items-center space-x-1">
                      {getStatusIcon(selectedComplaint.status)}
                      <span className={`px-2 py-1 rounded-full text-xs font-medium ${statusColors[selectedComplaint.status] || statusColors.pending}`}>
                        {selectedComplaint.status.replace('-', ' ').toUpperCase()}
                      </span>
                    </div>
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
                {/* Complaint Description */}
                <div className="mb-6">
                  <h3 className="font-semibold text-gray-900 mb-3">Complaint Details</h3>
                  <div className="bg-gray-50 rounded-lg p-4">
                    <p className="text-gray-700 whitespace-pre-wrap leading-relaxed">
                      {selectedComplaint.description}
                    </p>
                  </div>
                </div>

                {/* Attachments */}
                {selectedComplaint.attachments && selectedComplaint.attachments.length > 0 && (
                  <div className="mb-6">
                    <h3 className="font-semibold text-gray-900 mb-3">Attachments</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      {selectedComplaint.attachments.map((attachment, index) => (
                        <div key={index} className="flex items-center p-3 bg-gray-50 rounded-lg border">
                          <FaFileAlt className="text-blue-600 mr-3" />
                          <div className="flex-1">
                            <p className="text-sm font-medium text-gray-900">{attachment.originalName || attachment.filename}</p>
                            <p className="text-xs text-gray-500">
                              {attachment.size ? `${(attachment.size / 1024 / 1024).toFixed(2)} MB` : 'Unknown size'}
                            </p>
                          </div>
                          <a
                            href={attachment.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-blue-600 hover:text-blue-800 text-sm font-medium"
                          >
                            View
                          </a>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Conversation History */}
                <div className="mb-6">
                  <h3 className="font-semibold text-gray-900 mb-3">Conversation History</h3>
                  {selectedComplaint.responses && selectedComplaint.responses.length > 0 ? (
                    <div className="space-y-4">
                      {selectedComplaint.responses.map((response, index) => (
                        <div key={index} className={`p-4 rounded-lg ${
                          response.internalNote 
                            ? 'bg-red-50 border border-red-200' 
                            : response.user?.role === 'admin' || response.user?.role === 'staff'
                              ? 'bg-blue-50 border border-blue-200'
                              : 'bg-green-50 border border-green-200'
                        }`}>
                          <div className="flex items-center justify-between mb-2">
                            <div className="flex items-center space-x-2">
                              <FaUser className={`text-sm ${
                                response.user?.role === 'admin' || response.user?.role === 'staff'
                                  ? 'text-blue-600'
                                  : 'text-green-600'
                              }`} />
                              <span className="text-sm font-medium text-gray-900">
                                {response.user?.role === 'admin' || response.user?.role === 'staff'
                                  ? 'Support Team'
                                  : 'You'
                                }
                              </span>
                              {response.internalNote && (
                                <span className="text-xs bg-red-100 text-red-800 px-2 py-1 rounded-full">
                                  Internal Note
                                </span>
                              )}
                            </div>
                            <span className="text-xs text-gray-500">
                              {formatDate(response.timestamp)}
                            </span>
                          </div>
                          <p className="text-gray-700 leading-relaxed">{response.message}</p>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="text-center py-8 text-gray-500">
                      <FaComments className="h-8 w-8 mx-auto mb-2 text-gray-400" />
                      <p>No replies yet. We'll respond to your complaint soon.</p>
                    </div>
                  )}
                </div>

                {/* Customer Reply Section */}
                {selectedComplaint.status !== 'closed' && (
                  <div className="border-t pt-6">
                    <h3 className="font-semibold text-gray-900 mb-3">Add Your Reply</h3>
                    <div className="space-y-4">
                      <textarea
                        value={customerReply}
                        onChange={(e) => setCustomerReply(e.target.value)}
                        placeholder="Type your reply here..."
                        className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                        rows={4}
                      />
                      
                      <div className="flex items-center justify-between">
                        <p className="text-sm text-gray-500">
                          Your reply will be sent to our support team
                        </p>
                        
                        <div className="flex space-x-3">
                          <button
                            onClick={closeComplaintDetail}
                            className="bg-gray-300 text-gray-700 px-6 py-2 rounded-lg hover:bg-gray-400 transition-colors"
                          >
                            Close
                          </button>
                          <button
                            onClick={submitCustomerReply}
                            disabled={isReplying || !customerReply.trim()}
                            className="bg-blue-600 text-white px-6 py-2 rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center space-x-2"
                          >
                            {isReplying ? (
                              <>
                                <FaSpinner className="animate-spin" />
                                <span>Sending...</span>
                              </>
                            ) : (
                              <>
                                <FaPaperPlane />
                                <span>Send Reply</span>
                              </>
                            )}
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default MyComplaints;
