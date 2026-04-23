import { useState, useEffect } from 'react';
import { 
  FaBullhorn, 
  FaUsers, 
  FaUserTie, 
  FaUserShield, 
  FaExclamationTriangle, 
  FaInfoCircle, 
  FaCheckCircle,
  FaPlus,
  FaEdit,
  FaTrash,
  FaCalendarAlt,
  FaSearch,
  FaSync,
  FaTimes,
  FaPaperPlane
} from 'react-icons/fa';
import { getAuthHeaders, API_BASE } from '../../api/auth';

const AdminNotices = () => {
  const [formData, setFormData] = useState({
    title: '',
    content: '',
    targetAudience: 'all',
    targetRoles: []
  });
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState(null);
  const [notices, setNotices] = useState([]);
  const [filteredNotices, setFilteredNotices] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [editingNotice, setEditingNotice] = useState(null);
  const [filters, setFilters] = useState({
    priority: '',
    targetAudience: '',
    search: ''
  });
  const [currentPage, setCurrentPage] = useState(1);
  const [noticesPerPage] = useState(10);

  const priorityOptions = [
    { value: 'low', label: 'Low Priority', color: 'bg-green-100 text-green-800', icon: FaInfoCircle },
    { value: 'normal', label: 'Normal Priority', color: 'bg-blue-100 text-blue-800', icon: FaInfoCircle },
    { value: 'high', label: 'High Priority', color: 'bg-orange-100 text-orange-800', icon: FaExclamationTriangle },
    { value: 'urgent', label: 'Urgent', color: 'bg-red-100 text-red-800', icon: FaExclamationTriangle }
  ];

  const targetAudienceOptions = [
    { value: 'all', label: 'All Users', icon: FaUsers },
    { value: 'customer', label: 'Customers Only', icon: FaUsers },
    { value: 'staff', label: 'Staff Only', icon: FaUserTie },
    { value: 'admin', label: 'Administrators Only', icon: FaUserShield }
  ];

  const fetchNotices = async () => {
    try {
      const res = await fetch(`${API_BASE}/admin/notices`, { headers: getAuthHeaders() });
      if (!res.ok) throw new Error('Failed to load notices');
      const body = await res.json();
      const noticesList = body.data?.notices || [];
      setNotices(noticesList);
      setFilteredNotices(noticesList);
    } catch (err) {
      console.error('Error fetching notices:', err);
      setMessage({ type: 'error', text: 'Failed to load notices' });
    }
  };

  useEffect(() => {
    fetchNotices();
  }, []);

  useEffect(() => {
    filterNotices();
  }, [notices, filters]);

  const filterNotices = () => {
    let filtered = [...notices];

    if (filters.priority) {
      filtered = filtered.filter(notice => notice.priority === filters.priority);
    }

    if (filters.targetAudience) {
      filtered = filtered.filter(notice => 
        notice.targetRoles?.includes(filters.targetAudience) || 
        (filters.targetAudience === 'all' && (!notice.targetRoles || notice.targetRoles.length === 0))
      );
    }

    if (filters.search) {
      const searchLower = filters.search.toLowerCase();
      filtered = filtered.filter(notice => 
        notice.title?.toLowerCase().includes(searchLower) ||
        notice.content?.toLowerCase().includes(searchLower)
      );
    }

    setFilteredNotices(filtered);
    setCurrentPage(1);
  };

  const handleInputChange = (field, value) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const validateForm = () => {
    if (!formData.title.trim()) {
      setMessage({ type: 'error', text: 'Notice title is required' });
      return false;
    }
    if (!formData.content.trim()) {
      setMessage({ type: 'error', text: 'Notice content is required' });
      return false;
    }
    if (formData.title.length > 100) {
      setMessage({ type: 'error', text: 'Title must be less than 100 characters' });
      return false;
    }
    if (formData.content.length > 1000) {
      setMessage({ type: 'error', text: 'Content must be less than 1000 characters' });
      return false;
    }
    return true;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMessage(null);
    
    if (!validateForm()) return;

    setLoading(true);
    try {
      const payload = {
        title: formData.title.trim(),
        content: formData.content.trim(),
        targetAudience: formData.targetAudience,
        targetRoles: formData.targetAudience === 'all' ? [] : [formData.targetAudience]
      };

      const res = await fetch(`${API_BASE}/admin/notices`, {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify(payload)
      });

      const body = await res.json();
      if (!res.ok) {
        setMessage({ type: 'error', text: body.error_msg || body.message || 'Failed to post notice' });
        return;
      }

      setMessage({ type: 'success', text: 'Notice posted successfully!' });
      resetForm();
      fetchNotices();
    } catch (err) {
      console.error('Error posting notice:', err);
      setMessage({ type: 'error', text: 'Network error. Please try again.' });
    } finally {
      setLoading(false);
    }
  };

  const resetForm = () => {
    setFormData({
      title: '',
      content: '',
      targetAudience: 'all',
      targetRoles: []
    });
    setShowForm(false);
    setEditingNotice(null);
  };

  const getPriorityConfig = (priority) => {
    return priorityOptions.find(p => p.value === priority) || priorityOptions[1];
  };

  const getTargetAudienceConfig = (targetRoles) => {
    if (!targetRoles || targetRoles.length === 0) {
      return targetAudienceOptions[0];
    }
    return targetAudienceOptions.find(t => t.value === targetRoles[0]) || targetAudienceOptions[0];
  };
  const indexOfLastNotice = currentPage * noticesPerPage;
  const indexOfFirstNotice = indexOfLastNotice - noticesPerPage;
  const currentNotices = filteredNotices.slice(indexOfFirstNotice, indexOfLastNotice);
  const totalPages = Math.ceil(filteredNotices.length / noticesPerPage);

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-6xl mx-auto px-4 py-8">
        
        {/* Simple Header */}
        <div className="mb-8">
          <div className="bg-white rounded-lg shadow-sm border p-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-blue-600 rounded-lg flex items-center justify-center">
                  <FaBullhorn className="text-white h-5 w-5" />
                </div>
                <div>
                  <h1 className="text-2xl font-bold text-gray-900">Notice Management</h1>
                  <p className="text-gray-600">Create and manage system notices</p>
                </div>
              </div>
              
              <div className="flex items-center gap-3">
                <button
                  onClick={fetchNotices}
                  className="px-4 py-2 text-gray-700 border border-gray-300 rounded-lg hover:bg-gray-50 flex items-center gap-2"
                >
                  <FaSync className="h-4 w-4" />
                  Refresh
                </button>
                
                <button
                  onClick={() => setShowForm(!showForm)}
                  className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 flex items-center gap-2"
                >
                  <FaPlus className="h-4 w-4" />
                  Create Notice
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Message Alert */}
        {message && (
          <div className={`mb-6 p-4 rounded-lg border ${
            message.type === 'error' 
              ? 'bg-red-50 border-red-200 text-red-800' 
              : 'bg-green-50 border-green-200 text-green-800'
          }`}>
            <div className="flex items-center gap-3">
              <div className={`w-8 h-8 rounded-full flex items-center justify-center ${
                message.type === 'error' ? 'bg-red-100' : 'bg-green-100'
              }`}>
                {message.type === 'error' ? (
                  <FaExclamationTriangle className="h-4 w-4" />
                ) : (
                  <FaCheckCircle className="h-4 w-4" />
                )}
              </div>
              <span className="font-medium">{message.text}</span>
              <button
                onClick={() => setMessage(null)}
                className="ml-auto p-1 hover:bg-white/50 rounded"
              >
                <FaTimes className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}

        {/* Simple Notice Form */}
        {showForm && (
          <div className="mb-8">
            <div className="bg-white rounded-lg shadow-sm border">
              <div className="px-6 py-4 border-b border-gray-200">
                <div className="flex items-center justify-between">
                  <h2 className="text-lg font-semibold text-gray-900">
                    {editingNotice ? 'Edit Notice' : 'Create New Notice'}
                  </h2>
                  <button
                    onClick={resetForm}
                    className="p-1 text-gray-400 hover:text-gray-600"
                  >
                    <FaTimes className="h-5 w-5" />
                  </button>
                </div>
              </div>

              <div className="p-6">
                <form onSubmit={handleSubmit} className="space-y-4">
                  {/* Title Input */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Notice Title *
                    </label>
                    <input
                      type="text"
                      value={formData.title}
                      onChange={(e) => handleInputChange('title', e.target.value)}
                      placeholder="Enter notice title..."
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                      maxLength={100}
                      required
                    />
                    <p className="text-xs text-gray-500 mt-1">{formData.title.length}/100 characters</p>
                  </div>

                  {/* Content Textarea */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Notice Content *
                    </label>
                    <textarea
                      value={formData.content}
                      onChange={(e) => handleInputChange('content', e.target.value)}
                      placeholder="Write your notice content here..."
                      rows={4}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 resize-none"
                      maxLength={1000}
                      required
                    />
                    <p className="text-xs text-gray-500 mt-1">{formData.content.length}/1000 characters</p>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {/* Target Audience */}
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Target Audience
                      </label>
                      <select
                        value={formData.targetAudience}
                        onChange={(e) => handleInputChange('targetAudience', e.target.value)}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                      >
                        <option value="all">All Users</option>
                        <option value="customer">Customers Only</option>
                        <option value="staff">Staff Only</option>
                        <option value="admin">Administrators Only</option>
                      </select>
                    </div>
                  </div>

                  {/* Form Actions */}
                  <div className="flex items-center justify-end gap-3 pt-4 border-t border-gray-200">
                    <button
                      type="button"
                      onClick={resetForm}
                      className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50"
                    >
                      Cancel
                    </button>
                    
                    <button
                      type="submit"
                      disabled={loading}
                      className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
                    >
                      {loading ? (
                        <>
                          <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                          Publishing...
                        </>
                      ) : (
                        <>
                          <FaPaperPlane className="h-4 w-4" />
                          Publish Notice
                        </>
                      )}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          </div>
        )}

        {/* Simple Filters */}
        <div className="mb-6">
          <div className="bg-white rounded-lg shadow-sm border p-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Search */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Search</label>
                <div className="relative">
                  <FaSearch className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                  <input
                    type="text"
                    value={filters.search}
                    onChange={(e) => setFilters(prev => ({ ...prev, search: e.target.value }))}
                    placeholder="Search notices..."
                    className="w-full pl-10 pr-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  />
                </div>
              </div>

              {/* Priority filter removed as requested */}

              {/* Audience Filter */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Audience</label>
                <select
                  value={filters.targetAudience}
                  onChange={(e) => setFilters(prev => ({ ...prev, targetAudience: e.target.value }))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                >
                  <option value="">All Audiences</option>
                  {targetAudienceOptions.map(option => (
                    <option key={option.value} value={option.value}>{option.label}</option>
                  ))}
                </select>
              </div>
            </div>
          </div>
        </div>

        {/* Simple Notices List */}
        <div className="bg-white rounded-lg shadow-sm border">
          <div className="px-6 py-4 border-b border-gray-200">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold text-gray-900">
                Published Notices ({filteredNotices.length})
              </h3>
            </div>
          </div>

          <div className="divide-y divide-gray-200">
            {currentNotices.length === 0 ? (
              <div className="text-center py-12">
                <div className="w-16 h-16 bg-gray-100 rounded-full mx-auto mb-4 flex items-center justify-center">
                  <FaBullhorn className="h-8 w-8 text-gray-400" />
                </div>
                <h3 className="text-lg font-medium text-gray-900 mb-2">
                  {notices.length === 0 ? 'No notices yet' : 'No matches found'}
                </h3>
                <p className="text-gray-600 mb-4">
                  {notices.length === 0 
                    ? "Create your first notice to get started." 
                    : "Try adjusting your filters."
                  }
                </p>
                {notices.length === 0 && (
                  <button
                    onClick={() => setShowForm(true)}
                    className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 flex items-center gap-2 mx-auto"
                  >
                    <FaPlus className="h-4 w-4" />
                    Create First Notice
                  </button>
                )}
              </div>
            ) : (
              currentNotices.map((notice) => {
                const priorityConfig = getPriorityConfig(notice.priority);
                const audienceConfig = getTargetAudienceConfig(notice.targetRoles);
                const PriorityIcon = priorityConfig.icon;
                const AudienceIcon = audienceConfig.icon;

                return (
                  <div key={notice._id} className="p-6 hover:bg-gray-50">
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <h4 className="text-lg font-semibold text-gray-900 mb-2">
                          {notice.title}
                        </h4>
                        
                        <div className="flex items-center gap-3 mb-3">
                          <span className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium ${priorityConfig.color}`}>
                            <PriorityIcon className="h-3 w-3" />
                            {priorityConfig.label}
                          </span>
                          <span className="inline-flex items-center gap-1 px-2 py-1 bg-gray-100 text-gray-700 rounded-full text-xs font-medium">
                            <AudienceIcon className="h-3 w-3" />
                            {audienceConfig.label}
                          </span>
                        </div>
                        
                        <p className="text-gray-700 mb-3 line-clamp-2">
                          {notice.content}
                        </p>
                        
                        <div className="flex items-center gap-4 text-sm text-gray-500">
                          <div className="flex items-center gap-1">
                            <FaCalendarAlt className="h-3 w-3" />
                            <span>
                              {new Date(notice.createdAt).toLocaleDateString('en-US', {
                                year: 'numeric',
                                month: 'short',
                                day: 'numeric'
                              })}
                            </span>
                          </div>
                          {notice.postedBy && (
                            <div className="flex items-center gap-1">
                              <FaUserShield className="h-3 w-3" />
                              <span>
                                {notice.postedBy.fullName || notice.postedBy.email}
                              </span>
                            </div>
                          )}
                        </div>
                      </div>
                      
                      <div className="flex items-center gap-2 ml-4">
                        <button className="p-2 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg">
                          <FaEdit className="h-4 w-4" />
                        </button>
                        <button className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg">
                          <FaTrash className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Simple Pagination */}
          {totalPages > 1 && (
            <div className="px-6 py-4 border-t border-gray-200">
              <div className="flex items-center justify-between">
                <div className="text-sm text-gray-700">
                  Showing {indexOfFirstNotice + 1} to {Math.min(indexOfLastNotice, filteredNotices.length)} of {filteredNotices.length} notices
                </div>
                
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                    disabled={currentPage === 1}
                    className="px-3 py-1 border border-gray-300 text-gray-700 rounded hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    Previous
                  </button>
                  
                  <span className="px-3 py-1 bg-blue-600 text-white rounded">
                    {currentPage}
                  </span>
                  <span className="text-gray-500">of {totalPages}</span>
                  
                  <button
                    onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                    disabled={currentPage === totalPages}
                    className="px-3 py-1 border border-gray-300 text-gray-700 rounded hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    Next
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default AdminNotices;
