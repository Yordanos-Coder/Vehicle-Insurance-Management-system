import React, { useState, useEffect } from 'react';
import {
  FaCarCrash,
  FaEye,
  FaEdit,
  FaDownload,
  FaFilter,
  FaSearch,
  FaCalendarAlt,
  FaUser,
  FaExclamationTriangle,
  FaCheckCircle,
  FaClock,
  FaTimesCircle,
  FaFileAlt,
  FaChartBar,
  FaUserTie,
  FaPhone,
  FaEnvelope,
  FaMapMarkerAlt,
  FaCar,
  FaCamera,
  FaGavel,
  FaHospital,
  FaFlag,
  FaSort,
  FaSortUp,
  FaSortDown
} from 'react-icons/fa';
import { useNavigate } from 'react-router-dom';
import api from '../../api';
import { formatCurrency } from '../../utils/currency';

const AccidentReportDashboard = () => {
  const navigate = useNavigate();
  const [reports, setReports] = useState([]);
  const [statistics, setStatistics] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedReport, setSelectedReport] = useState(null);
  const [showReportModal, setShowReportModal] = useState(false);
  const [filters, setFilters] = useState({
    status: '',
    priority: '',
    assignedAdjustor: '',
    dateFrom: '',
    dateTo: '',
    search: ''
  });
  const [pagination, setPagination] = useState({
    current: 1,
    pages: 1,
    total: 0
  });
  const [sortBy, setSortBy] = useState('createdAt');
  const [sortOrder, setSortOrder] = useState('desc');

  useEffect(() => {
    fetchReports();
    fetchStatistics();
  }, [filters, pagination.current, sortBy, sortOrder]);

  const fetchReports = async () => {
    try {
      setLoading(true);
      const queryParams = new URLSearchParams({
        page: pagination.current,
        limit: 10,
        sortBy,
        sortOrder,
        ...filters
      });

      const response = await api.get(`/api/claims/accident-reports/all?${queryParams}`);
      
      if (response.data.success) {
        setReports(response.data.reports);
        setPagination(response.data.pagination);
      }
    } catch (error) {
      setError('Failed to fetch accident reports');
      console.error('Fetch reports error:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchStatistics = async () => {
    try {
      const response = await api.get('/api/claims/accident-reports/statistics');
      if (response.data.success) {
        setStatistics(response.data.statistics);
      }
    } catch (error) {
      console.error('Fetch statistics error:', error);
    }
  };

  const handleFilterChange = (field, value) => {
    setFilters(prev => ({ ...prev, [field]: value }));
    setPagination(prev => ({ ...prev, current: 1 }));
  };

  const handleSort = (field) => {
    if (sortBy === field) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortBy(field);
      setSortOrder('asc');
    }
  };

  const getSortIcon = (field) => {
    if (sortBy !== field) return <FaSort className="text-gray-400" />;
    return sortOrder === 'asc' ? <FaSortUp className="text-blue-600" /> : <FaSortDown className="text-blue-600" />;
  };

  const getStatusColor = (status) => {
    const colors = {
      draft: 'bg-gray-100 text-gray-800',
      submitted: 'bg-blue-100 text-blue-800',
      under_review: 'bg-yellow-100 text-yellow-800',
      approved: 'bg-green-100 text-green-800',
      rejected: 'bg-red-100 text-red-800',
      closed: 'bg-purple-100 text-purple-800'
    };
    return colors[status] || 'bg-gray-100 text-gray-800';
  };

  const getPriorityColor = (priority) => {
    const colors = {
      low: 'bg-green-100 text-green-800',
      normal: 'bg-blue-100 text-blue-800',
      high: 'bg-orange-100 text-orange-800',
      urgent: 'bg-red-100 text-red-800'
    };
    return colors[priority] || 'bg-blue-100 text-blue-800';
  };

  const getSeverityColor = (severity) => {
    const colors = {
      minor: 'bg-green-100 text-green-800',
      moderate: 'bg-yellow-100 text-yellow-800',
      major: 'bg-orange-100 text-orange-800',
      total_loss: 'bg-red-100 text-red-800'
    };
    return colors[severity] || 'bg-gray-100 text-gray-800';
  };

  const updateReportStatus = async (reportId, newStatus, notes = '') => {
    try {
      const response = await api.put(`/api/claims/accident-report/${reportId}/status`, {
        status: newStatus,
        notes
      });

      if (response.data.success) {
        fetchReports();
        setShowReportModal(false);
      }
    } catch (error) {
      setError('Failed to update report status');
    }
  };

  const viewReportDetails = (report) => {

    navigate(`/admin/accidents/${report._id}`);
  };

  const exportReport = async (reportId) => {
    try {
      const response = await api.post('/api/claims/accident-report/pdf', {
        reportData: reports.find(r => r._id === reportId)
      }, {
        responseType: 'blob'
      });

      const blob = new Blob([response.data], { type: 'application/pdf' });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `Accident_Report_${reportId}.pdf`;
      link.click();
      window.URL.revokeObjectURL(url);
    } catch (error) {
      setError('Failed to export report');
    }
  };

  const StatCard = ({ title, value, icon, color, subtitle }) => (
    <div className="bg-white rounded-xl shadow-md p-6 border border-gray-100">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-medium text-gray-600">{title}</p>
          <p className={`text-2xl font-bold ${color}`}>{value}</p>
          {subtitle && <p className="text-xs text-gray-500 mt-1">{subtitle}</p>}
        </div>
        <div className={`p-3 rounded-full ${color.replace('text-', 'bg-').replace('-600', '-100')}`}>
          {icon}
        </div>
      </div>
    </div>
  );

  return (
    <div className="p-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">
          Professional Accident Management
        </h1>
        <p className="text-gray-600">
          Comprehensive accident report management and analysis system
        </p>
      </div>

      {/* Statistics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <StatCard
          title="Total Reports"
          value={statistics.totalReports || 0}
          icon={<FaFileAlt className="text-blue-600" />}
          color="text-blue-600"
        />
        <StatCard
          title="Avg Processing Time"
          value={`${statistics.avgProcessingTime || 0} days`}
          icon={<FaClock className="text-orange-600" />}
          color="text-orange-600"
        />
        <StatCard
          title="Total Claim Amount"
          value={formatCurrency(statistics.totalClaimAmount || 0)}
          icon={<FaChartBar className="text-green-600" />}
          color="text-green-600"
        />
        <StatCard
          title="Pending Review"
          value={statistics.statusBreakdown?.submitted || 0}
          icon={<FaExclamationTriangle className="text-red-600" />}
          color="text-red-600"
        />
      </div>

      {/* Filters */}
      <div className="bg-white rounded-xl shadow-md p-6 mb-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
          <FaFilter />
          Filters & Search
        </h3>
        
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Search
            </label>
            <div className="relative">
              <FaSearch className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                value={filters.search}
                onChange={(e) => handleFilterChange('search', e.target.value)}
                placeholder="Report number, plate, location..."
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Status
            </label>
            <select
              value={filters.status}
              onChange={(e) => handleFilterChange('status', e.target.value)}
              className="w-full p-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="">All Statuses</option>
              <option value="draft">Draft</option>
              <option value="submitted">Submitted</option>
              <option value="under_review">Under Review</option>
              <option value="approved">Approved</option>
              <option value="rejected">Rejected</option>
              <option value="closed">Closed</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Priority
            </label>
            <select
              value={filters.priority}
              onChange={(e) => handleFilterChange('priority', e.target.value)}
              className="w-full p-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="">All Priorities</option>
              <option value="low">Low</option>
              <option value="normal">Normal</option>
              <option value="high">High</option>
              <option value="urgent">Urgent</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Date From
            </label>
            <input
              type="date"
              value={filters.dateFrom}
              onChange={(e) => handleFilterChange('dateFrom', e.target.value)}
              className="w-full p-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>
        </div>
      </div>

      {/* Reports Table */}
      <div className="bg-white rounded-xl shadow-md overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-200">
          <h3 className="text-lg font-semibold text-gray-900">Accident Management</h3>
        </div>

        {loading ? (
          <div className="p-8 text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
            <p className="text-gray-600 mt-4">Loading reports...</p>
          </div>
        ) : error ? (
          <div className="p-8 text-center">
            <FaTimesCircle className="text-red-500 text-4xl mx-auto mb-4" />
            <p className="text-red-600">{error}</p>
          </div>
        ) : reports.length === 0 ? (
          <div className="p-8 text-center">
            <FaFileAlt className="text-gray-400 text-4xl mx-auto mb-4" />
            <p className="text-gray-600">No accident reports found</p>
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50">
                  <tr>
                    <th 
                      className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100"
                      onClick={() => handleSort('reportNumber')}
                    >
                      <div className="flex items-center gap-2">
                        Report #
                        {getSortIcon('reportNumber')}
                      </div>
                    </th>
                    <th 
                      className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100"
                      onClick={() => handleSort('incidentDate')}
                    >
                      <div className="flex items-center gap-2">
                        Incident Date
                        {getSortIcon('incidentDate')}
                      </div>
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Customer
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Vehicle
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Status
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Priority
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Severity
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {reports.map((report) => (
                    <tr key={report._id} className="hover:bg-gray-50">
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center">
                          <FaCarCrash className="text-blue-600 mr-2" />
                          <span className="text-sm font-medium text-gray-900">
                            {report.reportNumber}
                          </span>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {new Date(report.incidentDate).toLocaleDateString()}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm text-gray-900">{report.customerId?.name}</div>
                        <div className="text-sm text-gray-500">{report.customerId?.email}</div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm text-gray-900">
                          {report.primaryVehicle?.make} {report.primaryVehicle?.model}
                        </div>
                        <div className="text-sm text-gray-500">{report.primaryVehicle?.plateNumber}</div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${getStatusColor(report.status)}`}>
                          {report.status.replace('_', ' ')}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${getPriorityColor(report.workflow?.priority)}`}>
                          {report.workflow?.priority || 'normal'}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${getSeverityColor(report.damage?.severity)}`}>
                          {report.damage?.severity || 'N/A'}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => viewReportDetails(report)}
                            className="text-blue-600 hover:text-blue-900"
                            title="View Details"
                          >
                            <FaEye />
                          </button>
                          <button
                            onClick={() => exportReport(report._id)}
                            className="text-green-600 hover:text-green-900"
                            title="Export PDF"
                          >
                            <FaDownload />
                          </button>
                          {report.status === 'submitted' && (
                            <button
                              onClick={() => updateReportStatus(report._id, 'under_review')}
                              className="text-orange-600 hover:text-orange-900"
                              title="Start Review"
                            >
                              <FaEdit />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            <div className="px-6 py-4 border-t border-gray-200">
              <div className="flex items-center justify-between">
                <div className="text-sm text-gray-700">
                  Showing {((pagination.current - 1) * 10) + 1} to {Math.min(pagination.current * 10, pagination.total)} of {pagination.total} results
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setPagination(prev => ({ ...prev, current: Math.max(1, prev.current - 1) }))}
                    disabled={pagination.current === 1}
                    className="px-3 py-1 border border-gray-300 rounded-md text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    Previous
                  </button>
                  <span className="px-3 py-1 text-sm text-gray-700">
                    Page {pagination.current} of {pagination.pages}
                  </span>
                  <button
                    onClick={() => setPagination(prev => ({ ...prev, current: Math.min(prev.pages, prev.current + 1) }))}
                    disabled={pagination.current === pagination.pages}
                    className="px-3 py-1 border border-gray-300 rounded-md text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    Next
                  </button>
                </div>
              </div>
            </div>
          </>
        )}
      </div>

      {/* Report Details Modal */}
      {showReportModal && selectedReport && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl shadow-2xl max-w-4xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b border-gray-200">
              <div className="flex justify-between items-center">
                <h3 className="text-xl font-bold text-gray-900">
                  Report Details - {selectedReport.reportNumber}
                </h3>
                <button
                  onClick={() => setShowReportModal(false)}
                  className="text-gray-400 hover:text-gray-600"
                >
                  <FaTimesCircle className="text-2xl" />
                </button>
              </div>
            </div>

            <div className="p-6 space-y-6">
              {/* Basic Information */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="bg-gray-50 p-4 rounded-lg">
                  <h4 className="font-semibold text-gray-900 mb-3 flex items-center gap-2">
                    <FaCalendarAlt />
                    Incident Information
                  </h4>
                  <div className="space-y-2 text-sm">
                    <div><strong>Date:</strong> {new Date(selectedReport.incidentDate).toLocaleDateString()}</div>
                    <div><strong>Time:</strong> {selectedReport.incidentTime}</div>
                    <div><strong>Type:</strong> {selectedReport.incident?.type?.replace('_', ' ')}</div>
                    <div><strong>Location:</strong> {selectedReport.location?.address}</div>
                  </div>
                </div>

                <div className="bg-gray-50 p-4 rounded-lg">
                  <h4 className="font-semibold text-gray-900 mb-3 flex items-center gap-2">
                    <FaUser />
                    Customer Information
                  </h4>
                  <div className="space-y-2 text-sm">
                    <div><strong>Name:</strong> {selectedReport.customerId?.name}</div>
                    <div><strong>Email:</strong> {selectedReport.customerId?.email}</div>
                    <div><strong>Phone:</strong> {selectedReport.customerId?.phone}</div>
                    <div><strong>Reported By:</strong> {selectedReport.reportedBy}</div>
                  </div>
                </div>

                <div className="bg-gray-50 p-4 rounded-lg">
                  <h4 className="font-semibold text-gray-900 mb-3 flex items-center gap-2">
                    <FaCar />
                    Vehicle Information
                  </h4>
                  <div className="space-y-2 text-sm">
                    <div><strong>Make/Model:</strong> {selectedReport.primaryVehicle?.make} {selectedReport.primaryVehicle?.model}</div>
                    <div><strong>Year:</strong> {selectedReport.primaryVehicle?.year}</div>
                    <div><strong>Plate:</strong> {selectedReport.primaryVehicle?.plateNumber}</div>
                    <div><strong>Driver:</strong> {selectedReport.primaryVehicle?.driverName}</div>
                  </div>
                </div>

                <div className="bg-gray-50 p-4 rounded-lg">
                  <h4 className="font-semibold text-gray-900 mb-3 flex items-center gap-2">
                    <FaExclamationTriangle />
                    Damage Assessment
                  </h4>
                  <div className="space-y-2 text-sm">
                    <div><strong>Severity:</strong> 
                      <span className={`ml-2 px-2 py-1 text-xs rounded-full ${getSeverityColor(selectedReport.damage?.severity)}`}>
                        {selectedReport.damage?.severity}
                      </span>
                    </div>
                    <div><strong>Estimated Cost:</strong> {selectedReport.damage?.estimatedCost ? formatCurrency(selectedReport.damage.estimatedCost) : 'N/A'}</div>
                    <div><strong>Driveable:</strong> {selectedReport.damage?.driveable ? 'Yes' : 'No'}</div>
                    <div><strong>Towing Required:</strong> {selectedReport.damage?.towingRequired ? 'Yes' : 'No'}</div>
                  </div>
                </div>
              </div>

              {/* Evidence Summary */}
              <div className="bg-gray-50 p-4 rounded-lg">
                <h4 className="font-semibold text-gray-900 mb-3 flex items-center gap-2">
                  <FaCamera />
                  Evidence Summary
                </h4>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                  <div className="text-center">
                    <div className="text-2xl font-bold text-blue-600">{selectedReport.evidence?.photos?.length || 0}</div>
                    <div className="text-gray-600">Photos</div>
                  </div>
                  <div className="text-center">
                    <div className="text-2xl font-bold text-green-600">{selectedReport.evidence?.videos?.length || 0}</div>
                    <div className="text-gray-600">Videos</div>
                  </div>
                  <div className="text-center">
                    <div className="text-2xl font-bold text-orange-600">{selectedReport.evidence?.documents?.length || 0}</div>
                    <div className="text-gray-600">Documents</div>
                  </div>
                  <div className="text-center">
                    <div className="text-2xl font-bold text-purple-600">{selectedReport.witnesses?.length || 0}</div>
                    <div className="text-gray-600">Witnesses</div>
                  </div>
                </div>
              </div>

              {/* Description */}
              {selectedReport.incident?.description && (
                <div className="bg-gray-50 p-4 rounded-lg">
                  <h4 className="font-semibold text-gray-900 mb-3">Incident Description</h4>
                  <p className="text-sm text-gray-700">{selectedReport.incident.description}</p>
                </div>
              )}

              {/* Status Actions */}
              <div className="flex justify-end gap-3 pt-4 border-t border-gray-200">
                <button
                  onClick={() => exportReport(selectedReport._id)}
                  className="px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 flex items-center gap-2"
                >
                  <FaDownload />
                  Export PDF
                </button>
                
                {selectedReport.status === 'submitted' && (
                  <button
                    onClick={() => updateReportStatus(selectedReport._id, 'under_review')}
                    className="px-4 py-2 bg-orange-600 text-white rounded-lg hover:bg-orange-700 flex items-center gap-2"
                  >
                    <FaEdit />
                    Start Review
                  </button>
                )}
                
                {selectedReport.status === 'under_review' && (
                  <>
                    <button
                      onClick={() => updateReportStatus(selectedReport._id, 'approved')}
                      className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 flex items-center gap-2"
                    >
                      <FaCheckCircle />
                      Approve
                    </button>
                    <button
                      onClick={() => updateReportStatus(selectedReport._id, 'rejected')}
                      className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 flex items-center gap-2"
                    >
                      <FaTimesCircle />
                      Reject
                    </button>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AccidentReportDashboard;
