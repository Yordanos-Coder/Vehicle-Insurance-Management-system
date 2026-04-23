import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { getAuthHeaders, API_BASE } from '../../api/auth';
import { 
  FaExclamationCircle, 
  FaCheckCircle, 
  FaClock, 
  FaSpinner,
  FaPlus,
  FaReply,
  FaPaperPlane,
  FaUser,
  FaUserShield
} from 'react-icons/fa';

const MyComplaints = () => {
  const navigate = useNavigate();
  const [complaints, setComplaints] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedComplaint, setSelectedComplaint] = useState(null);
  const [replyText, setReplyText] = useState('');
  const [submittingReply, setSubmittingReply] = useState(false);

  useEffect(() => {
    fetchComplaints();
  }, []);

  const fetchComplaints = async () => {
    try {
      setLoading(true);
      const response = await fetch(`${API_BASE}/complaints`, {
        headers: getAuthHeaders()
      });

      const data = await response.json();

      if (data.success) {
        setComplaints(data.data.complaints || []);
      } else {
        setError(data.error_msg || 'Failed to load complaints');
      }
    } catch (err) {
      console.error('Error fetching complaints:', err);
      setError('Failed to load complaints');
    } finally {
      setLoading(false);
    }
  };

  const handleReply = async (complaintId) => {
    if (!replyText.trim()) {
      alert('Please enter a reply message');
      return;
    }

    try {
      setSubmittingReply(true);
      const response = await fetch(`${API_BASE}/complaints/${complaintId}/reply`, {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify({ message: replyText })
      });

      const data = await response.json();

      if (data.success) {
        // Update the complaint in the list
        setComplaints(complaints.map(c => 
          c._id === complaintId ? data.data.complaint : c
        ));
        
        // Update selected complaint if it's the one we replied to
        if (selectedComplaint?._id === complaintId) {
          setSelectedComplaint(data.data.complaint);
        }

        setReplyText('');
        alert('Reply sent successfully!');
      } else {
        alert(data.error_msg || 'Failed to send reply');
      }
    } catch (err) {
      console.error('Error sending reply:', err);
      alert('Failed to send reply');
    } finally {
      setSubmittingReply(false);
    }
  };

  const getStatusBadge = (status) => {
    const badges = {
      pending: { color: 'bg-yellow-100 text-yellow-800', icon: FaClock, text: 'Pending' },
      'in-progress': { color: 'bg-blue-100 text-blue-800', icon: FaSpinner, text: 'In Progress' },
      resolved: { color: 'bg-green-100 text-green-800', icon: FaCheckCircle, text: 'Resolved' },
      closed: { color: 'bg-gray-100 text-gray-800', icon: FaCheckCircle, text: 'Closed' }
    };

    const badge = badges[status] || badges.pending;
    const Icon = badge.icon;

    return (
      <span className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-sm font-medium ${badge.color}`}>
        <Icon className="w-3 h-3" />
        {badge.text}
      </span>
    );
  };

  const getCategoryName = (type) => {
    const categories = {
      claim_processing: 'Claim Processing',
      policy_management: 'Policy Management',
      payment_billing: 'Payment & Billing',
      customer_service: 'Customer Service',
      technical_issues: 'Technical Issues',
      documentation: 'Documentation',
      other: 'Other'
    };
    return categories[type] || type;
  };

  const formatDate = (date) => {
    return new Date(date).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <FaSpinner className="w-12 h-12 text-blue-600 animate-spin mx-auto mb-4" />
          <p className="text-gray-600">Loading your complaints...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-7xl mx-auto px-4">
        {/* Header */}
        <div className="mb-8 flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">My Complaints</h1>
            <p className="text-gray-600 mt-2">
              View and manage your submitted complaints
            </p>
          </div>
          <button
            onClick={() => navigate('/customer/complaints/new')}
            className="flex items-center gap-2 bg-blue-600 text-white px-6 py-3 rounded-lg hover:bg-blue-700 transition-colors"
          >
            <FaPlus />
            New Complaint
          </button>
        </div>

        {/* Error Message */}
        {error && (
          <div className="mb-6 bg-red-50 border border-red-200 rounded-lg p-4">
            <div className="flex items-center gap-3">
              <FaExclamationCircle className="text-red-600" />
              <span className="text-red-800">{error}</span>
            </div>
          </div>
        )}

        {/* Complaints List */}
        {complaints.length === 0 ? (
          <div className="bg-white rounded-lg shadow-sm p-12 text-center">
            <FaExclamationCircle className="w-16 h-16 text-gray-400 mx-auto mb-4" />
            <h3 className="text-xl font-semibold text-gray-900 mb-2">No Complaints Yet</h3>
            <p className="text-gray-600 mb-6">
              You haven't submitted any complaints. If you have any issues, feel free to submit one.
            </p>
            <button
              onClick={() => navigate('/customer/complaints/new')}
              className="inline-flex items-center gap-2 bg-blue-600 text-white px-6 py-3 rounded-lg hover:bg-blue-700 transition-colors"
            >
              <FaPlus />
              Submit Your First Complaint
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Complaints List */}
            <div className="space-y-4">
              {complaints.map((complaint) => (
                <div
                  key={complaint._id}
                  onClick={() => setSelectedComplaint(complaint)}
                  className={`bg-white rounded-lg shadow-sm p-6 cursor-pointer transition-all hover:shadow-md ${
                    selectedComplaint?._id === complaint._id ? 'ring-2 ring-blue-500' : ''
                  }`}
                >
                  <div className="flex justify-between items-start mb-3">
                    <h3 className="text-lg font-semibold text-gray-900 flex-1">
                      {complaint.title}
                    </h3>
                    {getStatusBadge(complaint.status)}
                  </div>

                  <p className="text-gray-600 text-sm mb-3 line-clamp-2">
                    {complaint.description}
                  </p>

                  <div className="flex items-center justify-between text-sm text-gray-500">
                    <span className="flex items-center gap-2">
                      <span className="font-medium">{getCategoryName(complaint.complaintType)}</span>
                    </span>
                    <span>{formatDate(complaint.createdAt)}</span>
                  </div>

                  {complaint.responses && complaint.responses.length > 0 && (
                    <div className="mt-3 pt-3 border-t border-gray-200">
                      <span className="text-sm text-blue-600 font-medium flex items-center gap-1">
                        <FaReply className="w-3 h-3" />
                        {complaint.responses.length} {complaint.responses.length === 1 ? 'Reply' : 'Replies'}
                      </span>
                    </div>
                  )}
                </div>
              ))}
            </div>

            {/* Complaint Details & Replies */}
            <div className="lg:sticky lg:top-8 lg:self-start">
              {selectedComplaint ? (
                <div className="bg-white rounded-lg shadow-sm">
                  {/* Header */}
                  <div className="p-6 border-b border-gray-200">
                    <div className="flex justify-between items-start mb-4">
                      <h2 className="text-2xl font-bold text-gray-900">
                        {selectedComplaint.title}
                      </h2>
                      {getStatusBadge(selectedComplaint.status)}
                    </div>

                    <div className="space-y-2 text-sm text-gray-600">
                      <div className="flex items-center gap-2">
                        <span className="font-medium">Category:</span>
                        <span>{getCategoryName(selectedComplaint.complaintType)}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="font-medium">Submitted:</span>
                        <span>{formatDate(selectedComplaint.createdAt)}</span>
                      </div>
                    </div>
                  </div>

                  {/* Original Message */}
                  <div className="p-6 border-b border-gray-200 bg-gray-50">
                    <h3 className="text-sm font-semibold text-gray-700 mb-2">Your Message:</h3>
                    <p className="text-gray-800 whitespace-pre-wrap">{selectedComplaint.description}</p>
                  </div>

                  {/* Responses */}
                  <div className="p-6 max-h-96 overflow-y-auto">
                    <h3 className="text-lg font-semibold text-gray-900 mb-4">
                      Conversation ({selectedComplaint.responses?.length || 0})
                    </h3>

                    {selectedComplaint.responses && selectedComplaint.responses.length > 0 ? (
                      <div className="space-y-4">
                        {selectedComplaint.responses.map((response, index) => {
                          const isAdmin = response.user?.role === 'admin' || response.user?.role === 'staff';
                          
                          return (
                            <div
                              key={index}
                              className={`p-4 rounded-lg ${
                                isAdmin ? 'bg-blue-50 border-l-4 border-blue-500' : 'bg-gray-50 border-l-4 border-gray-300'
                              }`}
                            >
                              <div className="flex items-start gap-3">
                                <div className={`p-2 rounded-full ${isAdmin ? 'bg-blue-100' : 'bg-gray-200'}`}>
                                  {isAdmin ? (
                                    <FaUserShield className={`w-4 h-4 ${isAdmin ? 'text-blue-600' : 'text-gray-600'}`} />
                                  ) : (
                                    <FaUser className="w-4 h-4 text-gray-600" />
                                  )}
                                </div>
                                <div className="flex-1">
                                  <div className="flex items-center justify-between mb-1">
                                    <span className={`font-semibold text-sm ${isAdmin ? 'text-blue-900' : 'text-gray-900'}`}>
                                      {response.user?.fullName || 'Unknown'} 
                                      {isAdmin && <span className="ml-2 text-xs text-blue-600">(Support Team)</span>}
                                    </span>
                                    <span className="text-xs text-gray-500">
                                      {formatDate(response.timestamp)}
                                    </span>
                                  </div>
                                  <p className="text-gray-800 text-sm whitespace-pre-wrap">
                                    {response.message}
                                  </p>
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    ) : (
                      <p className="text-gray-500 text-center py-8">
                        No replies yet. We'll respond to your complaint soon.
                      </p>
                    )}
                  </div>

                  {/* Reply Form */}
                  {selectedComplaint.status !== 'closed' && (
                    <div className="p-6 border-t border-gray-200 bg-gray-50">
                      <h3 className="text-sm font-semibold text-gray-700 mb-3">Add a Reply:</h3>
                      <textarea
                        value={replyText}
                        onChange={(e) => setReplyText(e.target.value)}
                        placeholder="Type your reply here..."
                        className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 resize-none"
                        rows="4"
                        disabled={submittingReply}
                      />
                      <button
                        onClick={() => handleReply(selectedComplaint._id)}
                        disabled={submittingReply || !replyText.trim()}
                        className="mt-3 w-full flex items-center justify-center gap-2 bg-blue-600 text-white px-6 py-3 rounded-lg hover:bg-blue-700 transition-colors disabled:bg-gray-400 disabled:cursor-not-allowed"
                      >
                        {submittingReply ? (
                          <>
                            <FaSpinner className="animate-spin" />
                            Sending...
                          </>
                        ) : (
                          <>
                            <FaPaperPlane />
                            Send Reply
                          </>
                        )}
                      </button>
                    </div>
                  )}

                  {selectedComplaint.status === 'closed' && (
                    <div className="p-6 border-t border-gray-200 bg-gray-100">
                      <p className="text-center text-gray-600">
                        This complaint has been closed. If you need further assistance, please submit a new complaint.
                      </p>
                    </div>
                  )}
                </div>
              ) : (
                <div className="bg-white rounded-lg shadow-sm p-12 text-center">
                  <FaExclamationCircle className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                  <p className="text-gray-500">
                    Select a complaint to view details and replies
                  </p>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default MyComplaints;
