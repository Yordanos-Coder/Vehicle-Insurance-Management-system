import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  FaFileAlt, 
  FaEye, 
  FaDownload,
  FaExclamationTriangle,
  FaCheckCircle,
  FaClock,
  FaTimes,
  FaCamera,
  FaMapMarkerAlt,
  FaCalendarAlt,
  FaUser,
  FaCar,
  FaSearch,
  FaFilter,
  FaHistory,
  FaUserTie,
  FaClipboardCheck,
  FaSpinner,
  FaImage,
  FaFilePdf,
  FaFileAudio,
  FaChevronRight,
  FaInfoCircle,
  FaExclamation,
  FaBan,
  FaLock,
  FaSync,
  FaPlus,
  FaCarCrash
} from 'react-icons/fa';
import api from '../../api';
import { formatCurrency } from '../../utils/currency';

const ClaimsManagement = () => {
  const navigate = useNavigate();
  const [accidents, setAccidents] = useState([]);
  const [loading, setLoading] = useState(false);
  const [selectedAccident, setSelectedAccident] = useState(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [statistics, setStatistics] = useState({
    total: 0,
    byStatus: {},
    recentActivity: 0
  });
  const [error, setError] = useState(null);
  const [imageViewerOpen, setImageViewerOpen] = useState(false);
  const [selectedImage, setSelectedImage] = useState(null);
  const [imageGallery, setImageGallery] = useState([]);
  const [currentImageIndex, setCurrentImageIndex] = useState(0);

  useEffect(() => {
    loadAccidents();
  }, [currentPage, searchTerm, statusFilter]);

  const loadAccidents = async () => {
    setLoading(true);
    setError(null);
    try {
      const params = {
        page: currentPage,
        limit: 10,
        ...(searchTerm && { search: searchTerm }),
        ...(statusFilter !== 'all' && { status: statusFilter })
      };

      const response = await api.get('/claims/accident-reports/my-reports', { params });
      
      if (response.data.success) {
        setAccidents(response.data.data.accidents || []);
        setTotalPages(response.data.data.totalPages || 1);
        setStatistics(response.data.data.stats || { total: 0, byStatus: {}, recentActivity: 0 });
      } else {
        setError('Failed to load your accident reports');
      }
    } catch (error) {
      console.error('Failed to load accidents:', error);
      setError(error.response?.data?.error_msg || 'Failed to load your accident reports');
    } finally {
      setLoading(false);
    }
  };

  const loadAccidentDetail = async (accidentId) => {
    try {
      const response = await api.get(`/claims/accident-report/${accidentId}`);
      if (response.data.success) {
        setSelectedAccident(response.data.data.accident);
      } else {
        setError('Failed to load accident details');
      }
    } catch (error) {
      console.error('Failed to load accident detail:', error);
      setError(error.response?.data?.error_msg || 'Failed to load accident details');
    }
  };

  const handleSearch = (e) => {
    setSearchTerm(e.target.value);
    setCurrentPage(1);
  };

  const handleStatusFilter = (status) => {
    setStatusFilter(status);
    setCurrentPage(1);
  };

  const handleViewAccident = (accident) => {
    loadAccidentDetail(accident._id);
  };

  const openImageViewer = (images, startIndex = 0) => {
    setImageGallery(images);
    setCurrentImageIndex(startIndex);
    setSelectedImage(images[startIndex]);
    setImageViewerOpen(true);
  };

  const closeImageViewer = () => {
    setImageViewerOpen(false);
    setSelectedImage(null);
    setImageGallery([]);
    setCurrentImageIndex(0);
  };

  const navigateImage = (direction) => {
    const newIndex = direction === 'next' 
      ? (currentImageIndex + 1) % imageGallery.length
      : (currentImageIndex - 1 + imageGallery.length) % imageGallery.length;
    
    setCurrentImageIndex(newIndex);
    setSelectedImage(imageGallery[newIndex]);
  };

  const getStatusIcon = (status) => {
    switch (status?.toLowerCase()) {
      case 'submitted': return <FaClock className="text-blue-500" />;
      case 'under_review': return <FaSpinner className="text-yellow-500 animate-spin" />;
      case 'approved': return <FaCheckCircle className="text-green-500" />;
      case 'rejected': return <FaBan className="text-red-500" />;
      case 'closed': return <FaLock className="text-gray-500" />;
      default: return <FaInfoCircle className="text-gray-500" />;
    }
  };

  const getStatusColor = (status) => {
    switch (status?.toLowerCase()) {
      case 'submitted': return 'bg-blue-100 text-blue-800 border-blue-200';
      case 'under_review': return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      case 'approved': return 'bg-green-100 text-green-800 border-green-200';
      case 'rejected': return 'bg-red-100 text-red-800 border-red-200';
      case 'closed': return 'bg-gray-100 text-gray-800 border-gray-200';
      default: return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  const getStatusText = (status) => {
    switch (status?.toLowerCase()) {
      case 'submitted': return 'Submitted';
      case 'under_review': return 'Under Review';
      case 'approved': return 'Approved';
      case 'rejected': return 'Rejected';
      case 'closed': return 'Closed';
      default: return status || 'Unknown';
    }
  };

  const formatDate = (dateString) => {
    if (!dateString) return 'N/A';
    try {
      return new Date(dateString).toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric'
      });
    } catch {
      return 'Invalid Date';
    }
  };

  const formatDateTime = (dateString) => {
    if (!dateString) return 'N/A';
    try {
      return new Date(dateString).toLocaleString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });
    } catch {
      return 'Invalid Date';
    }
  };

  const getAdminWorkStatus = (adminWork) => {
    if (!adminWork) return null;

    const hasRecentActivity = adminWork.lastUpdated && 
      (new Date() - new Date(adminWork.lastUpdated)) / (1000 * 60 * 60 * 24) <= 7;

    return {
      assignedTo: adminWork.assignedTo,
      lastUpdated: adminWork.lastUpdated,
      hasRecentActivity,
      reviewedBy: adminWork.reviewedBy,
      reviewedAt: adminWork.reviewedAt,
      adminNotes: adminWork.adminNotes,
      priority: adminWork.priority || 'medium'
    };
  };

  if (loading && accidents.length === 0) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 p-4 sm:p-6">
        <div className="max-w-7xl mx-auto">
          <div className="flex items-center justify-center min-h-96">
            <div className="text-center">
              <FaSpinner className="text-4xl text-blue-600 animate-spin mx-auto mb-4" />
              <p className="text-lg text-gray-600">Loading your accident reports...</p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 p-4 sm:p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <div className="bg-white rounded-2xl shadow-lg p-6 sm:p-8">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between">
              <div className="mb-4 sm:mb-0">
                <h1 className="text-3xl sm:text-4xl font-bold text-gray-900 mb-2">My Claims</h1>
                <p className="text-gray-600">Track your accident reports and see admin progress</p>
              </div>
              <div className="flex items-center space-x-4">
                <button
                  onClick={() => navigate('/customer/claims/report')}
                  className="flex items-center px-6 py-3 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors font-medium"
                >
                  <FaCarCrash className="mr-2" />
                  Report New Accident
                </button>
                <button
                  onClick={loadAccidents}
                  className="flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                >
                  <FaSync className="mr-2" />
                  Refresh
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Statistics Dashboard */}
        <div className="mb-8">
          <div className="bg-white rounded-2xl shadow-lg p-6">
            <h2 className="text-xl font-semibold text-gray-900 mb-6">Claims Overview</h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
              <div 
                className={`p-4 rounded-xl border-2 cursor-pointer transition-all hover:shadow-md ${
                  statusFilter === 'all' ? 'bg-blue-50 border-blue-200' : 'bg-gray-50 border-gray-200'
                }`}
                onClick={() => handleStatusFilter('all')}
              >
                <div className="flex items-center justify-between mb-2">
                  <FaFileAlt className="text-blue-600 text-xl" />
                  <span className="text-2xl font-bold text-gray-900">{statistics.total}</span>
                </div>
                <p className="text-sm font-medium text-gray-600">Total Claims</p>
              </div>

              {Object.entries(statistics.byStatus).map(([status, count]) => (
                <div 
                  key={status}
                  className={`p-4 rounded-xl border-2 cursor-pointer transition-all hover:shadow-md ${
                    statusFilter === status ? 'bg-blue-50 border-blue-200' : 'bg-gray-50 border-gray-200'
                  }`}
                  onClick={() => handleStatusFilter(status)}
                >
                  <div className="flex items-center justify-between mb-2">
                    {getStatusIcon(status)}
                    <span className="text-2xl font-bold text-gray-900">{count}</span>
                  </div>
                  <p className="text-sm font-medium text-gray-600">{getStatusText(status)}</p>
                </div>
              ))}

              <div className="p-4 rounded-xl bg-green-50 border-2 border-green-200">
                <div className="flex items-center justify-between mb-2">
                  <FaHistory className="text-green-600 text-xl" />
                  <span className="text-2xl font-bold text-gray-900">{statistics.recentActivity}</span>
                </div>
                <p className="text-sm font-medium text-gray-600">Recent Updates</p>
              </div>
            </div>
          </div>
        </div>

        {/* Search and Filters */}
        <div className="mb-6">
          <div className="bg-white rounded-xl shadow-md p-4">
            <div className="flex flex-col sm:flex-row gap-4">
              <div className="flex-1">
                <div className="relative">
                  <FaSearch className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
                  <input
                    type="text"
                    placeholder="Search by report number, location, or vehicle..."
                    value={searchTerm}
                    onChange={handleSearch}
                    className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>
              </div>
              <div className="flex items-center space-x-2">
                <FaFilter className="text-gray-400" />
                <select
                  value={statusFilter}
                  onChange={(e) => handleStatusFilter(e.target.value)}
                  className="px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  <option value="all">All Status</option>
                  <option value="submitted">Submitted</option>
                  <option value="under_review">Under Review</option>
                  <option value="approved">Approved</option>
                  <option value="rejected">Rejected</option>
                  <option value="closed">Closed</option>
                </select>
              </div>
            </div>
          </div>
        </div>

        {/* Error Message */}
        {error && (
          <div className="mb-6">
            <div className="bg-red-50 border border-red-200 rounded-xl p-4">
              <div className="flex items-center">
                <FaExclamationTriangle className="text-red-500 mr-3" />
                <p className="text-red-700">{error}</p>
              </div>
            </div>
          </div>
        )}

        {/* Claims List */}
        <div className="bg-white rounded-2xl shadow-lg overflow-hidden">
          {loading ? (
            <div className="p-8 text-center">
              <FaSpinner className="text-3xl text-blue-600 animate-spin mx-auto mb-4" />
              <p className="text-gray-600">Loading...</p>
            </div>
          ) : accidents.length === 0 ? (
            <div className="p-12 text-center">
              <FaFileAlt className="text-6xl text-gray-300 mx-auto mb-6" />
              <h3 className="text-xl font-semibold text-gray-900 mb-2">No Claims Found</h3>
              <p className="text-gray-600 mb-6">
                {searchTerm || statusFilter !== 'all' 
                  ? 'No accident reports match your current filters.' 
                  : 'You haven\'t reported any accidents yet.'}
              </p>
              {searchTerm || statusFilter !== 'all' ? (
                <button
                  onClick={() => {
                    setSearchTerm('');
                    setStatusFilter('all');
                  }}
                  className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                >
                  Clear Filters
                </button>
              ) : null}
            </div>
          ) : (
            <div className="divide-y divide-gray-200">
              {accidents.map((accident) => {
                const adminWork = getAdminWorkStatus(accident.adminWork);
                
                return (
                  <div key={accident._id} className="p-6 hover:bg-gray-50 transition-colors">
                    <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between">
                      <div className="flex-1 mb-4 lg:mb-0">
                        {/* Header */}
                        <div className="flex items-center mb-3">
                          {getStatusIcon(accident.status)}
                          <h3 className="text-lg font-semibold text-gray-900 ml-3">
                            {accident.reportNumber || accident.claimNumber}
                          </h3>
                          <span className={`ml-3 px-3 py-1 rounded-full text-xs font-medium border ${getStatusColor(accident.status)}`}>
                            {getStatusText(accident.status)}
                          </span>
                          {adminWork?.hasRecentActivity && (
                            <span className="ml-2 px-2 py-1 bg-green-100 text-green-800 text-xs font-medium rounded-full">
                              Recent Update
                            </span>
                          )}
                        </div>

                        {/* Details Grid */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-4">
                          <div className="flex items-center text-sm text-gray-600">
                            <FaCalendarAlt className="mr-2 text-gray-400" />
                            <span>{formatDate(accident.date || accident.incidentDate)}</span>
                          </div>
                          <div className="flex items-center text-sm text-gray-600">
                            <FaMapMarkerAlt className="mr-2 text-gray-400" />
                            <span className="truncate">{accident.locationText || 'Unknown Location'}</span>
                          </div>
                          <div className="flex items-center text-sm text-gray-600">
                            <FaCar className="mr-2 text-gray-400" />
                            <span className="truncate">
                              {accident.vehicleMake && accident.vehicleModel 
                                ? `${accident.vehicleMake} ${accident.vehicleModel}`
                                : accident.insuredVehicle?.make && accident.insuredVehicle?.model
                                ? `${accident.insuredVehicle.make} ${accident.insuredVehicle.model}`
                                : accident.primaryVehicle?.make && accident.primaryVehicle?.model
                                ? `${accident.primaryVehicle.make} ${accident.primaryVehicle.model}`
                                : 'Vehicle Info N/A'}
                            </span>
                          </div>
                          <div className="flex items-center text-sm text-gray-600">
                            <FaCamera className="mr-2 text-gray-400" />
                            <span>{accident.evidenceCount || 0} Evidence Files</span>
                          </div>
                        </div>

                        {/* Admin Work Status */}
                        {adminWork && (
                          <div className="bg-blue-50 rounded-lg p-3 mb-3">
                            <div className="flex items-center justify-between mb-2">
                              <h4 className="text-sm font-semibold text-blue-900">Admin Status</h4>
                              <span className={`px-2 py-1 rounded text-xs font-medium ${
                                adminWork.priority === 'high' ? 'bg-red-100 text-red-800' :
                                adminWork.priority === 'medium' ? 'bg-yellow-100 text-yellow-800' :
                                'bg-green-100 text-green-800'
                              }`}>
                                {adminWork.priority} priority
                              </span>
                            </div>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-sm">
                              {adminWork.assignedTo && (
                                <div className="flex items-center text-blue-700">
                                  <FaUserTie className="mr-2" />
                                  <span>Assigned to: {adminWork.assignedTo}</span>
                                </div>
                              )}
                              {adminWork.lastUpdated && (
                                <div className="flex items-center text-blue-700">
                                  <FaClock className="mr-2" />
                                  <span>Updated: {formatDate(adminWork.lastUpdated)}</span>
                                </div>
                              )}
                              {adminWork.reviewedBy && (
                                <div className="flex items-center text-blue-700">
                                  <FaClipboardCheck className="mr-2" />
                                  <span>Reviewed by: {adminWork.reviewedBy}</span>
                                </div>
                              )}
                            </div>
                            {adminWork.adminNotes && (
                              <div className="mt-2 p-2 bg-white rounded border">
                                <p className="text-sm text-gray-700">
                                  <strong>Admin Notes:</strong> {adminWork.adminNotes}
                                </p>
                              </div>
                            )}
                          </div>
                        )}

                        {/* Description */}
                        {accident.description && (
                          <p className="text-gray-700 text-sm line-clamp-2">{accident.description}</p>
                        )}
                      </div>

                      {/* Actions */}
                      <div className="flex items-center space-x-3">
                        <button
                          onClick={() => handleViewAccident(accident)}
                          className="flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                        >
                          <FaEye className="mr-2" />
                          View Details
                        </button>
                        <FaChevronRight className="text-gray-400" />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="mt-6 flex items-center justify-center space-x-4">
            <button
              onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
              disabled={currentPage === 1}
              className="px-4 py-2 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Previous
            </button>
            <span className="text-gray-600">
              Page {currentPage} of {totalPages}
            </span>
            <button
              onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
              disabled={currentPage === totalPages}
              className="px-4 py-2 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Next
            </button>
          </div>
        )}

        {/* Accident Details Modal */}
        {selectedAccident && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-2xl max-w-6xl w-full max-h-screen overflow-y-auto">
              {/* Modal Header */}
              <div className="sticky top-0 bg-white border-b border-gray-200 p-6 rounded-t-2xl">
                <div className="flex items-center justify-between">
                  <div className="flex items-center">
                    {getStatusIcon(selectedAccident.status)}
                    <h2 className="text-2xl font-bold text-gray-900 ml-3">
                      {selectedAccident.reportNumber || selectedAccident.claimNumber}
                    </h2>
                    <span className={`ml-3 px-3 py-1 rounded-full text-sm font-medium border ${getStatusColor(selectedAccident.status)}`}>
                      {getStatusText(selectedAccident.status)}
                    </span>
                  </div>
                  <button
                    onClick={() => setSelectedAccident(null)}
                    className="p-2 text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded-lg transition-colors"
                  >
                    <FaTimes className="text-xl" />
                  </button>
                </div>
              </div>

              {/* Modal Content */}
              <div className="p-6">
                {/* Admin Work Status - Prominent Display */}
                {selectedAccident.adminWork && (
                  <div className="mb-8 bg-gradient-to-r from-blue-50 to-indigo-50 rounded-xl p-6 border border-blue-200">
                    <h3 className="text-lg font-semibold text-blue-900 mb-4 flex items-center">
                      <FaUserTie className="mr-2" />
                      Admin Work Progress
                    </h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                      {selectedAccident.adminWork.assignedTo && (
                        <div className="bg-white rounded-lg p-4 border border-blue-100">
                          <div className="flex items-center mb-2">
                            <FaUser className="text-blue-600 mr-2" />
                            <span className="font-medium text-gray-900">Assigned To</span>
                          </div>
                          <p className="text-blue-700">{selectedAccident.adminWork.assignedTo}</p>
                        </div>
                      )}
                      
                      {selectedAccident.adminWork.lastUpdated && (
                        <div className="bg-white rounded-lg p-4 border border-blue-100">
                          <div className="flex items-center mb-2">
                            <FaClock className="text-blue-600 mr-2" />
                            <span className="font-medium text-gray-900">Last Updated</span>
                          </div>
                          <p className="text-blue-700">{formatDateTime(selectedAccident.adminWork.lastUpdated)}</p>
                        </div>
                      )}

                      {selectedAccident.adminWork.priority && (
                        <div className="bg-white rounded-lg p-4 border border-blue-100">
                          <div className="flex items-center mb-2">
                            <FaExclamation className="text-blue-600 mr-2" />
                            <span className="font-medium text-gray-900">Priority</span>
                          </div>
                          <span className={`px-2 py-1 rounded text-sm font-medium ${
                            selectedAccident.adminWork.priority === 'high' ? 'bg-red-100 text-red-800' :
                            selectedAccident.adminWork.priority === 'medium' ? 'bg-yellow-100 text-yellow-800' :
                            'bg-green-100 text-green-800'
                          }`}>
                            {selectedAccident.adminWork.priority} priority
                          </span>
                        </div>
                      )}

                      {selectedAccident.adminWork.reviewedBy && (
                        <div className="bg-white rounded-lg p-4 border border-blue-100">
                          <div className="flex items-center mb-2">
                            <FaClipboardCheck className="text-blue-600 mr-2" />
                            <span className="font-medium text-gray-900">Reviewed By</span>
                          </div>
                          <p className="text-blue-700">{selectedAccident.adminWork.reviewedBy}</p>
                          {selectedAccident.adminWork.reviewedAt && (
                            <p className="text-sm text-gray-600 mt-1">
                              on {formatDate(selectedAccident.adminWork.reviewedAt)}
                            </p>
                          )}
                        </div>
                      )}

                      {selectedAccident.adminWork.approvedBy && (
                        <div className="bg-white rounded-lg p-4 border border-green-100">
                          <div className="flex items-center mb-2">
                            <FaCheckCircle className="text-green-600 mr-2" />
                            <span className="font-medium text-gray-900">Approved By</span>
                          </div>
                          <p className="text-green-700">{selectedAccident.adminWork.approvedBy}</p>
                          {selectedAccident.adminWork.approvedAt && (
                            <p className="text-sm text-gray-600 mt-1">
                              on {formatDate(selectedAccident.adminWork.approvedAt)}
                            </p>
                          )}
                        </div>
                      )}

                      {selectedAccident.adminWork.rejectedBy && (
                        <div className="bg-white rounded-lg p-4 border border-red-100">
                          <div className="flex items-center mb-2">
                            <FaBan className="text-red-600 mr-2" />
                            <span className="font-medium text-gray-900">Rejected By</span>
                          </div>
                          <p className="text-red-700">{selectedAccident.adminWork.rejectedBy}</p>
                          {selectedAccident.adminWork.rejectedAt && (
                            <p className="text-sm text-gray-600 mt-1">
                              on {formatDate(selectedAccident.adminWork.rejectedAt)}
                            </p>
                          )}
                          {selectedAccident.adminWork.rejectionReason && (
                            <div className="mt-2 p-2 bg-red-50 rounded border border-red-200">
                              <p className="text-sm text-red-700">
                                <strong>Reason:</strong> {selectedAccident.adminWork.rejectionReason}
                              </p>
                            </div>
                          )}
                        </div>
                      )}
                    </div>

                    {selectedAccident.adminWork.adminNotes && (
                      <div className="mt-4 bg-white rounded-lg p-4 border border-blue-100">
                        <h4 className="font-medium text-gray-900 mb-2">Admin Notes</h4>
                        <p className="text-gray-700">{selectedAccident.adminWork.adminNotes}</p>
                      </div>
                    )}
                  </div>
                )}

                {/* Accident Details Grid */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
                  {/* Basic Information */}
                  <div className="bg-gray-50 rounded-xl p-6">
                    <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
                      <FaInfoCircle className="mr-2 text-blue-600" />
                      Incident Details
                    </h3>
                    <div className="space-y-3">
                      <div>
                        <span className="text-sm font-medium text-gray-500">Date & Time:</span>
                        <p className="text-gray-900">
                          {formatDate(selectedAccident.incidentDate || selectedAccident.date)}
                          {selectedAccident.incidentTime && ` at ${selectedAccident.incidentTime}`}
                        </p>
                      </div>
                      <div>
                        <span className="text-sm font-medium text-gray-500">Location:</span>
                        <p className="text-gray-900">{selectedAccident.locationText || 'N/A'}</p>
                      </div>
                      <div>
                        <span className="text-sm font-medium text-gray-500">Report Submitted:</span>
                        <p className="text-gray-900">{formatDateTime(selectedAccident.submittedAt || selectedAccident.reportDate)}</p>
                      </div>
                      {selectedAccident.severity && (
                        <div>
                          <span className="text-sm font-medium text-gray-500">Severity:</span>
                          <p className="text-gray-900">{selectedAccident.severity}</p>
                        </div>
                      )}
                      {selectedAccident.estimatedDamage && (
                        <div>
                          <span className="text-sm font-medium text-gray-500">Estimated Damage:</span>
                          <p className="text-gray-900">{formatCurrency(selectedAccident.estimatedDamage)}</p>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Vehicle Information */}
                  <div className="bg-gray-50 rounded-xl p-6">
                    <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
                      <FaCar className="mr-2 text-blue-600" />
                      Vehicle Information
                    </h3>
                    <div className="space-y-3">
                      <div>
                        <span className="text-sm font-medium text-gray-500">Make & Model:</span>
                        <p className="text-gray-900">
                          {selectedAccident.vehicleMake && selectedAccident.vehicleModel 
                            ? `${selectedAccident.vehicleMake} ${selectedAccident.vehicleModel}`
                            : selectedAccident.insuredVehicle?.make && selectedAccident.insuredVehicle?.model
                            ? `${selectedAccident.insuredVehicle.make} ${selectedAccident.insuredVehicle.model}`
                            : selectedAccident.primaryVehicle?.make && selectedAccident.primaryVehicle?.model
                            ? `${selectedAccident.primaryVehicle.make} ${selectedAccident.primaryVehicle.model}`
                            : 'N/A'}
                        </p>
                      </div>
                      <div>
                        <span className="text-sm font-medium text-gray-500">Registration Number:</span>
                        <p className="text-gray-900 font-mono">
                          {selectedAccident.vehiclePlate || 
                           selectedAccident.insuredVehicle?.registrationNumber || 
                           selectedAccident.primaryVehicle?.plateNumber || 
                           'N/A'}
                        </p>
                      </div>
                      <div>
                        <span className="text-sm font-medium text-gray-500">Year:</span>
                        <p className="text-gray-900">
                          {selectedAccident.vehicleYear || 
                           selectedAccident.insuredVehicle?.yearOfManufacture || 
                           selectedAccident.primaryVehicle?.year || 
                           'N/A'}
                        </p>
                      </div>
                      <div>
                        <span className="text-sm font-medium text-gray-500">Color:</span>
                        <p className="text-gray-900">
                          {selectedAccident.vehicleColor || 
                           selectedAccident.insuredVehicle?.color || 
                           selectedAccident.primaryVehicle?.color || 
                           'N/A'}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Description */}
                {selectedAccident.description && (
                  <div className="mb-8">
                    <h3 className="text-lg font-semibold text-gray-900 mb-4">Description</h3>
                    <div className="bg-gray-50 rounded-xl p-6">
                      <p className="text-gray-700 leading-relaxed">{selectedAccident.description}</p>
                    </div>
                  </div>
                )}

                {/* Evidence Files */}
                {selectedAccident.evidence && (
                  <div className="mb-8">
                    <div className="flex items-center justify-between mb-4">
                      <h3 className="text-lg font-semibold text-gray-900 flex items-center">
                        <FaCamera className="mr-2 text-blue-600" />
                        Evidence Files
                      </h3>
                      {selectedAccident.evidence.photos?.length > 0 && (
                        <button
                          onClick={() => openImageViewer(selectedAccident.evidence.photos, 0)}
                          className="flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors text-sm"
                        >
                          <FaImage className="mr-2" />
                          View All Images ({selectedAccident.evidence.photos.length})
                        </button>
                      )}
                    </div>
                    
                    {selectedAccident.evidence.photos?.length > 0 && (
                      <div className="mb-6">
                        <h4 className="font-medium text-gray-900 mb-3">Photos ({selectedAccident.evidence.photos.length})</h4>
                        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
                          {selectedAccident.evidence.photos.map((photo, index) => (
                            <div 
                              key={index} 
                              className="relative group cursor-pointer"
                              onClick={() => openImageViewer(selectedAccident.evidence.photos, index)}
                            >
                              <img 
                                src={photo.url} 
                                alt={photo.displayName || `Photo ${index + 1}`}
                                className="w-full h-32 object-cover rounded-lg border shadow-sm group-hover:shadow-lg group-hover:scale-105 transition-all duration-200"
                                onError={(e) => {
                                  e.target.style.display = 'none';
                                  e.target.nextSibling.style.display = 'flex';
                                }}
                              />
                              <div className="hidden w-full h-32 bg-gray-100 rounded-lg border items-center justify-center">
                                <FaImage className="text-gray-400 text-2xl" />
                              </div>
                              <div className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-30 rounded-lg transition-all duration-200 flex items-center justify-center">
                                <FaEye className="text-white opacity-0 group-hover:opacity-100 text-2xl transition-opacity duration-200" />
                              </div>
                              <p className="text-xs text-gray-600 mt-1 truncate">{photo.displayName || `Photo ${index + 1}`}</p>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {selectedAccident.evidence.videos?.length > 0 && (
                      <div className="mb-6">
                        <h4 className="font-medium text-gray-900 mb-3">Videos ({selectedAccident.evidence.videos.length})</h4>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          {selectedAccident.evidence.videos.map((video, index) => (
                            <div key={index} className="bg-gray-50 rounded-lg p-4">
                              <video 
                                src={video.url} 
                                className="w-full h-48 rounded border"
                              />
                              <p className="text-sm text-gray-600 mt-2">{video.displayName || `Video ${index + 1}`}</p>
                              <button
                                onClick={() => window.open(video.url, '_blank')}
                                className="mt-2 w-full flex items-center justify-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors text-sm"
                              >
                                <FaEye className="mr-2" />
                                View Full Size
                              </button>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {selectedAccident.evidence.documents?.length > 0 && (
                      <div className="mb-6">
                        <h4 className="font-medium text-gray-900 mb-3">Documents ({selectedAccident.evidence.documents.length})</h4>
                        <div className="space-y-2">
                          {selectedAccident.evidence.documents.map((doc, index) => (
                            <div key={index} className="flex items-center p-3 bg-gray-50 rounded-lg border hover:bg-gray-100 transition-colors">
                              <FaFilePdf className="text-red-500 mr-3 text-xl" />
                              <div className="flex-1">
                                <a 
                                  href={doc.url} 
                                  target="_blank" 
                                  rel="noopener noreferrer"
                                  className="text-blue-600 hover:text-blue-800 font-medium"
                                >
                                  {doc.displayName || `Document ${index + 1}`}
                                </a>
                              </div>
                              <FaDownload className="text-gray-400 ml-2" />
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {selectedAccident.evidence.audioRecordings?.length > 0 && (
                      <div>
                        <h4 className="font-medium text-gray-900 mb-3">Audio Recordings ({selectedAccident.evidence.audioRecordings.length})</h4>
                        <div className="space-y-3">
                          {selectedAccident.evidence.audioRecordings.map((audio, index) => (
                            <div key={index} className="flex items-center p-3 bg-gray-50 rounded-lg border">
                              <FaFileAudio className="text-purple-500 mr-3 text-xl" />
                              <div className="flex-1">
                                <audio src={audio.url} controls className="w-full" />
                                <p className="text-sm text-gray-600 mt-1">{audio.displayName || `Audio ${index + 1}`}</p>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {(!selectedAccident.evidence.photos?.length && 
                      !selectedAccident.evidence.videos?.length && 
                      !selectedAccident.evidence.documents?.length && 
                      !selectedAccident.evidence.audioRecordings?.length) && (
                      <div className="text-center py-8 bg-gray-50 rounded-xl">
                        <FaCamera className="text-gray-300 text-4xl mx-auto mb-3" />
                        <p className="text-gray-600">No evidence files uploaded</p>
                      </div>
                    )}
                  </div>
                )}

                {/* Additional Details */}
                {(selectedAccident.policyHolder || selectedAccident.insuredVehicle || selectedAccident.driverDetails) && (
                  <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    {/* Policy Holder */}
                    {selectedAccident.policyHolder && (
                      <div className="bg-blue-50 rounded-xl p-6">
                        <h4 className="font-semibold text-blue-900 mb-3">Policy Holder</h4>
                        <div className="space-y-2 text-sm">
                          <div>
                            <span className="text-blue-700 font-medium">Name:</span>
                            <p className="text-blue-800">{selectedAccident.policyHolder.name || 'N/A'}</p>
                          </div>
                          <div>
                            <span className="text-blue-700 font-medium">Email:</span>
                            <p className="text-blue-800">{selectedAccident.policyHolder.email || 'N/A'}</p>
                          </div>
                          <div>
                            <span className="text-blue-700 font-medium">Phone:</span>
                            <p className="text-blue-800">{selectedAccident.policyHolder.phone || 'N/A'}</p>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Driver Details */}
                    {selectedAccident.driverDetails && (
                      <div className="bg-green-50 rounded-xl p-6">
                        <h4 className="font-semibold text-green-900 mb-3">Driver Information</h4>
                        <div className="space-y-2 text-sm">
                          <div>
                            <span className="text-green-700 font-medium">Name:</span>
                            <p className="text-green-800">{selectedAccident.driverDetails.name || 'N/A'}</p>
                          </div>
                          <div>
                            <span className="text-green-700 font-medium">License:</span>
                            <p className="text-green-800">{selectedAccident.driverDetails.licenseNumber || 'N/A'}</p>
                          </div>
                          <div>
                            <span className="text-green-700 font-medium">Experience:</span>
                            <p className="text-green-800">{selectedAccident.driverDetails.drivingExperience || 'N/A'} years</p>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Damage Information */}
                    {selectedAccident.damage && (
                      <div className="bg-orange-50 rounded-xl p-6">
                        <h4 className="font-semibold text-orange-900 mb-3">Damage Assessment</h4>
                        <div className="space-y-2 text-sm">
                          <div>
                            <span className="text-orange-700 font-medium">Severity:</span>
                            <p className="text-orange-800">{selectedAccident.damage.severity || 'N/A'}</p>
                          </div>
                          <div>
                            <span className="text-orange-700 font-medium">Estimated Cost:</span>
                            <p className="text-orange-800">
                              {selectedAccident.damage.estimatedCost 
                                ? formatCurrency(selectedAccident.damage.estimatedCost) 
                                : 'N/A'}
                            </p>
                          </div>
                          <div>
                            <span className="text-orange-700 font-medium">Driveable:</span>
                            <p className="text-orange-800">
                              {selectedAccident.damage.driveable !== undefined 
                                ? (selectedAccident.damage.driveable ? 'Yes' : 'No') 
                                : 'N/A'}
                            </p>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Image Viewer Modal */}
        {imageViewerOpen && selectedImage && (
          <div className="fixed inset-0 bg-black bg-opacity-95 flex items-center justify-center z-50 p-4">
            <div className="relative w-full h-full flex items-center justify-center">
              {/* Close Button */}
              <button
                onClick={closeImageViewer}
                className="absolute top-4 right-4 p-3 bg-white bg-opacity-20 hover:bg-opacity-30 rounded-full text-white transition-all z-10"
              >
                <FaTimes className="text-2xl" />
              </button>

              {/* Navigation Buttons */}
              {imageGallery.length > 1 && (
                <>
                  <button
                    onClick={() => navigateImage('prev')}
                    className="absolute left-4 p-3 bg-white bg-opacity-20 hover:bg-opacity-30 rounded-full text-white transition-all z-10"
                  >
                    <FaChevronRight className="text-2xl transform rotate-180" />
                  </button>
                  <button
                    onClick={() => navigateImage('next')}
                    className="absolute right-4 p-3 bg-white bg-opacity-20 hover:bg-opacity-30 rounded-full text-white transition-all z-10"
                  >
                    <FaChevronRight className="text-2xl" />
                  </button>
                </>
              )}

              {/* Image Counter */}
              <div className="absolute top-4 left-4 px-4 py-2 bg-white bg-opacity-20 rounded-lg text-white font-medium z-10">
                {currentImageIndex + 1} / {imageGallery.length}
              </div>

              {/* Main Image */}
              <div className="max-w-7xl max-h-full flex items-center justify-center">
                <img
                  src={selectedImage.url}
                  alt={selectedImage.displayName || 'Evidence photo'}
                  className="max-w-full max-h-[90vh] object-contain rounded-lg shadow-2xl"
                  onError={(e) => {
                    e.target.src = 'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" width="400" height="300"%3E%3Crect fill="%23ddd" width="400" height="300"/%3E%3Ctext fill="%23999" x="50%25" y="50%25" text-anchor="middle" dy=".3em"%3EImage not available%3C/text%3E%3C/svg%3E';
                  }}
                />
              </div>

              {/* Image Info */}
              {selectedImage.displayName && (
                <div className="absolute bottom-4 left-1/2 transform -translate-x-1/2 px-6 py-3 bg-white bg-opacity-20 rounded-lg text-white text-center max-w-2xl">
                  <p className="font-medium">{selectedImage.displayName}</p>
                  {selectedImage.description && (
                    <p className="text-sm mt-1 opacity-90">{selectedImage.description}</p>
                  )}
                </div>
              )}

              {/* Download Button */}
              <a
                href={selectedImage.url}
                download={selectedImage.displayName || 'evidence-photo.jpg'}
                className="absolute bottom-4 right-4 p-3 bg-white bg-opacity-20 hover:bg-opacity-30 rounded-full text-white transition-all z-10"
                title="Download image"
              >
                <FaDownload className="text-xl" />
              </a>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default ClaimsManagement;
