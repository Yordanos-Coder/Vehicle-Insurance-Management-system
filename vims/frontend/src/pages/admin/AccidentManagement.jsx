import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-hot-toast';
import api from '../../api';
import '../../styles/AccidentManagement.css';
import InitiatePaymentModal from '../../components/admin/InitiatePaymentModal';

const AccidentManagement = () => {
  const [accidents, setAccidents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [selectedAccidents, setSelectedAccidents] = useState([]);
  const [showBulkActions, setShowBulkActions] = useState(false);
  const [sortBy, setSortBy] = useState('reportDate');
  const [sortOrder, setSortOrder] = useState('desc');
  const [dateRange, setDateRange] = useState({ start: '', end: '' });
  const [showStatusModal, setShowStatusModal] = useState(false);
  const [selectedAccidentForAction, setSelectedAccidentForAction] = useState(null);
  const [statusChangeReason, setStatusChangeReason] = useState('');
  const [newStatus, setNewStatus] = useState('');
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [selectedAccidentForPayment, setSelectedAccidentForPayment] = useState(null);
  const [statistics, setStatistics] = useState({
    totalReports: 0,
    pendingReview: 0,
    underReview: 0,
    approved: 0,
    rejected: 0,
    closed: 0,
    paid: 0
  });
  const navigate = useNavigate();

  const fetchAccidents = async (page = 1, search = '', status = 'all') => {
    try {
      setLoading(true);
      
      const params = {
        page,
        limit: 12, // Show 12 cards per page
        sortBy,
        sortOrder,
        ...(search && { search }),
        ...(status !== 'all' && { status }),
        ...(dateRange.start && { startDate: dateRange.start }),
        ...(dateRange.end && { endDate: dateRange.end })
      };

      const response = await api.get('/admin/accidents', { params });

      if (response.data.success) {
        setAccidents(response.data.data.accidents || []);
        setTotalPages(response.data.data.totalPages || 1);
        setCurrentPage(response.data.data.currentPage || 1);
        
        if (response.data.data.statistics) {
          setStatistics(response.data.data.statistics);
        } else {
          updateStatistics(response.data.data.accidents || []);
        }
      } else {
        setError('Failed to load accidents');
      }
    } catch (err) {
      console.error('Error fetching accidents:', err);
      setError(err.response?.data?.error_msg || err.response?.data?.message || 'Failed to load accidents');
    } finally {
      setLoading(false);
    }
  };

  const updateStatistics = (accidentsList) => {
    const stats = {
      totalReports: accidentsList.length,
      pendingReview: accidentsList.filter(acc => acc.status === 'submitted').length,
      underReview: accidentsList.filter(acc => acc.status === 'under_review').length,
      approved: accidentsList.filter(acc => acc.status === 'approved').length,
      rejected: accidentsList.filter(acc => acc.status === 'rejected').length,
      closed: accidentsList.filter(acc => acc.status === 'closed').length,
      paid: accidentsList.filter(acc => acc.paymentStatus === 'completed' || acc.isPaid).length
    };
    setStatistics(stats);
  };

  useEffect(() => {
    fetchAccidents(currentPage, searchTerm, statusFilter);
  }, [currentPage, searchTerm, statusFilter, sortBy, sortOrder, dateRange]);

  const handleSearch = (e) => {
    setSearchTerm(e.target.value);
    setCurrentPage(1);
  };

  const handleStatusFilter = (e) => {
    setStatusFilter(e.target.value);
    setCurrentPage(1);
  };

  const handleStatCardClick = (status) => {
    const statusMapping = {
      'totalReports': 'all',
      'pendingReview': 'submitted',
      'underReview': 'under_review',
      'approved': 'approved',
      'rejected': 'rejected',
      'closed': 'closed',
      'paid': 'paid'
    };
    
    const filterValue = statusMapping[status] || 'all';
    setStatusFilter(filterValue);
    setCurrentPage(1);
    setSearchTerm('');
  };

  const handleViewAccident = (accidentId) => {
    navigate(`/admin/accidents/${accidentId}`);
  };

  const handleStatusChange = async (accidentId, status, reason) => {
    try {
      await api.put(`/admin/accidents/${accidentId}/status`, {
        status,
        reason
      });

      toast.success('Status updated successfully');
      fetchAccidents(currentPage, searchTerm, statusFilter);
      setShowStatusModal(false);
      setSelectedAccidentForAction(null);
      setStatusChangeReason('');
      setNewStatus('');
    } catch (err) {
      console.error('Error updating status:', err);
      toast.error(err.response?.data?.error_msg || 'Failed to update status');
    }
  };

  const handlePayCompensation = (accident) => {
    if (accident.status !== 'approved') {
      toast.error('Accident must be approved before initiating payment');
      return;
    }
    
    setSelectedAccidentForPayment(accident);
    setShowPaymentModal(true);
  };

  const handlePaymentSuccess = () => {
    toast.success('Payment processed successfully!');
    setShowPaymentModal(false);
    setSelectedAccidentForPayment(null);
    fetchAccidents(currentPage, searchTerm, statusFilter);
  };

  const handleExportData = async (format) => {
    try {
      const params = {
        search: searchTerm,
        status: statusFilter !== 'all' ? statusFilter : undefined,
        startDate: dateRange.start,
        endDate: dateRange.end
      };

      const response = await api.get(`/admin/accidents/export/${format}`, {
        params,
        responseType: 'blob'
      });

      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `accidents_report.${format}`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
      toast.success('Export completed successfully');
    } catch (err) {
      console.error('Error exporting data:', err);
      toast.error('Failed to export data');
    }
  };

  const handleDateRangeFilter = () => {
    setCurrentPage(1);
    fetchAccidents(1, searchTerm, statusFilter);
  };

  const clearFilters = () => {
    setSearchTerm('');
    setStatusFilter('all');
    setDateRange({ start: '', end: '' });
    setSortBy('reportDate');
    setSortOrder('desc');
    setCurrentPage(1);
  };

  const getStatusBadge = (status) => {
    const statusClasses = {
      'draft': 'status-draft',
      'submitted': 'status-submitted',
      'under_review': 'status-review',
      'approved': 'status-approved',
      'rejected': 'status-rejected',
      'closed': 'status-closed'
    };

    return (
      <span className={`status-badge ${statusClasses[status] || 'status-default'}`}>
        {status?.replace('_', ' ').toUpperCase() || 'UNKNOWN'}
      </span>
    );
  };

  const getPaymentStatusBadge = (accident) => {
    const isPaid = accident.paymentStatus === 'completed' || accident.isPaid;
    const isProcessing = accident.paymentStatus === 'processing';
    const isPending = accident.paymentStatus === 'pending';
    const isFailed = accident.paymentStatus === 'failed';
    
    if (accident.status !== 'approved' && accident.status !== 'closed') {
      return <span className="payment-badge not-applicable">N/A</span>;
    }
    
    if (isPaid) {
      return <span className="payment-badge paid">✓ Paid</span>;
    }
    
    if (isProcessing) {
      return <span className="payment-badge processing">⏳ Processing</span>;
    }
    
    if (isFailed) {
      return <span className="payment-badge failed">✗ Failed</span>;
    }
    
    if (isPending) {
      return <span className="payment-badge pending">⏸ Pending</span>;
    }
    
    return <span className="payment-badge unpaid">💰 Unpaid</span>;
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

  if (loading) {
    return (
      <div className="accident-management">
        <div className="loading-container">
          <div className="loading-spinner"></div>
          <p>Loading accidents...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="accident-management">
        <div className="error-container">
          <div className="error-icon">⚠️</div>
          <h3>Error Loading Accidents</h3>
          <p>{error}</p>
          <button 
            className="retry-button"
            onClick={() => fetchAccidents(currentPage, searchTerm, statusFilter)}
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="accident-management">
      <div className="page-header">
        <div className="header-content">
          <h1>Accident Reports Management</h1>
          <p>Manage and track all accident reports, claims, and compensation payments</p>
        </div>
      </div>

      {/* Statistics Dashboard */}
      <div className="statistics-dashboard">
        <div className="stats-grid">
          <div 
            className={`stat-card total-reports ${statusFilter === 'all' ? 'active' : ''}`}
            onClick={() => handleStatCardClick('totalReports')}
          >
            <div className="stat-icon">
              <span className="icon">📋</span>
            </div>
            <div className="stat-content">
              <div className="stat-number">{statistics.totalReports}</div>
              <div className="stat-label">Total Reports</div>
            </div>
          </div>

          <div 
            className={`stat-card pending-review ${statusFilter === 'submitted' ? 'active' : ''}`}
            onClick={() => handleStatCardClick('pendingReview')}
          >
            <div className="stat-icon">
              <span className="icon">🔄</span>
            </div>
            <div className="stat-content">
              <div className="stat-number">{statistics.pendingReview}</div>
              <div className="stat-label">Pending Review</div>
            </div>
          </div>

          <div 
            className={`stat-card under-review ${statusFilter === 'under_review' ? 'active' : ''}`}
            onClick={() => handleStatCardClick('underReview')}
          >
            <div className="stat-icon">
              <span className="icon">⚠️</span>
            </div>
            <div className="stat-content">
              <div className="stat-number">{statistics.underReview}</div>
              <div className="stat-label">Under Review</div>
            </div>
          </div>

          <div 
            className={`stat-card approved ${statusFilter === 'approved' ? 'active' : ''}`}
            onClick={() => handleStatCardClick('approved')}
          >
            <div className="stat-icon">
              <span className="icon">✅</span>
            </div>
            <div className="stat-content">
              <div className="stat-number">{statistics.approved}</div>
              <div className="stat-label">Approved</div>
            </div>
          </div>

          <div 
            className={`stat-card rejected ${statusFilter === 'rejected' ? 'active' : ''}`}
            onClick={() => handleStatCardClick('rejected')}
          >
            <div className="stat-icon">
              <span className="icon">❌</span>
            </div>
            <div className="stat-content">
              <div className="stat-number">{statistics.rejected}</div>
              <div className="stat-label">Rejected</div>
            </div>
          </div>

          <div 
            className={`stat-card closed ${statusFilter === 'closed' ? 'active' : ''}`}
            onClick={() => handleStatCardClick('closed')}
          >
            <div className="stat-icon">
              <span className="icon">🔒</span>
            </div>
            <div className="stat-content">
              <div className="stat-number">{statistics.closed}</div>
              <div className="stat-label">Closed</div>
            </div>
          </div>

          <div 
            className={`stat-card paid ${statusFilter === 'paid' ? 'active' : ''}`}
            onClick={() => handleStatCardClick('paid')}
          >
            <div className="stat-icon">
              <span className="icon">💰</span>
            </div>
            <div className="stat-content">
              <div className="stat-number">{statistics.paid}</div>
              <div className="stat-label">Paid</div>
            </div>
          </div>
        </div>
      </div>

      {/* Filters Section */}
      <div className="filters-section">
        <div className="filters-row">
          <div className="search-box">
            <input
              type="text"
              placeholder="Search by customer name, report number, or vehicle..."
              value={searchTerm}
              onChange={handleSearch}
              className="search-input"
            />
          </div>
          
          <div className="filter-group">
            <select
              value={statusFilter}
              onChange={handleStatusFilter}
              className="status-filter"
            >
              <option value="all">All Status</option>
              <option value="draft">Draft</option>
              <option value="submitted">Submitted</option>
              <option value="under_review">Under Review</option>
              <option value="approved">Approved</option>
              <option value="rejected">Rejected</option>
              <option value="closed">Closed</option>
              <option value="paid">Paid</option>
            </select>
          </div>

          <div className="date-range-filter">
            <input
              type="date"
              value={dateRange.start}
              onChange={(e) => setDateRange(prev => ({ ...prev, start: e.target.value }))}
              className="date-input"
              placeholder="Start Date"
            />
            <input
              type="date"
              value={dateRange.end}
              onChange={(e) => setDateRange(prev => ({ ...prev, end: e.target.value }))}
              className="date-input"
              placeholder="End Date"
            />
            <button onClick={handleDateRangeFilter} className="apply-date-filter">
              Apply
            </button>
          </div>

          <div className="action-buttons">
            <button onClick={clearFilters} className="clear-filters-btn">
              Clear Filters
            </button>
            
            <div className="export-dropdown">
              <button className="export-btn">Export ▼</button>
              <div className="export-menu">
                <button onClick={() => handleExportData('csv')}>Export CSV</button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Accidents Cards Grid */}
      <div className="accidents-cards-container">
        {accidents.length === 0 ? (
          <div className="no-data">
            <div className="no-data-icon">📋</div>
            <h3>No Accidents Found</h3>
            <p>No accident reports match your current filters.</p>
          </div>
        ) : (
          <div className="accidents-cards-grid">
            {accidents.map((accident) => (
              <div key={accident._id} className="accident-card">
                {/* Card Header */}
                <div className="accident-card-header">
                  <div className="card-header-left">
                    <div className="report-number-badge">
                      📋 {accident.reportNumber || `#${accident._id?.slice(-8)?.toUpperCase()}`}
                    </div>
                    {getStatusBadge(accident.status)}
                  </div>
                  <div className="card-header-right">
                    {getPaymentStatusBadge(accident)}
                  </div>
                </div>

                {/* Card Body */}
                <div className="accident-card-body">
                  {/* Customer Info */}
                  <div className="card-section">
                    <div className="section-icon">👤</div>
                    <div className="section-content">
                      <div className="section-title">Customer</div>
                      <div className="section-value">
                        {accident.customerId?.fullName || 
                         accident.policyHolder?.name || 
                         accident.reportedBy || 
                         'N/A'}
                      </div>
                      <div className="section-meta">
                        📞 {accident.customerId?.phone || accident.policyHolder?.phone || 'N/A'}
                      </div>
                    </div>
                  </div>

                  {/* Vehicle Info */}
                  <div className="card-section">
                    <div className="section-icon">🚗</div>
                    <div className="section-content">
                      <div className="section-title">Vehicle</div>
                      <div className="section-value">
                        {(accident.insuredVehicle?.make || accident.primaryVehicle?.make) && 
                         (accident.insuredVehicle?.model || accident.primaryVehicle?.model)
                          ? `${accident.insuredVehicle?.make || accident.primaryVehicle?.make} ${accident.insuredVehicle?.model || accident.primaryVehicle?.model}`
                          : 'N/A'}
                      </div>
                      <div className="section-meta vehicle-plate">
                        🚗 {accident.insuredVehicle?.registrationNumber || 
                             accident.primaryVehicle?.plateNumber || 
                             'N/A'}
                      </div>
                    </div>
                  </div>

                  {/* Incident Details */}
                  <div className="card-section">
                    <div className="section-icon">📅</div>
                    <div className="section-content">
                      <div className="section-title">Incident Date</div>
                      <div className="section-value">
                        {formatDate(accident.incidentDate)}
                      </div>
                      {accident.incidentTime && (
                        <div className="section-meta">
                          🕐 {accident.incidentTime}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Location */}
                  <div className="card-section full-width">
                    <div className="section-icon">📍</div>
                    <div className="section-content">
                      <div className="section-title">Location</div>
                      <div className="section-value">
                        {accident.location?.address || 
                         accident.accidentDetails?.placeOfAccident ||
                         accident.location?.city || 
                         'N/A'}
                      </div>
                    </div>
                  </div>

                  {/* Submitted Date */}
                  <div className="card-section full-width">
                    <div className="section-icon">📝</div>
                    <div className="section-content">
                      <div className="section-title">Submitted</div>
                      <div className="section-value">
                        {formatDate(accident.reportDate || accident.createdAt)}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Card Footer - Actions */}
                <div className="accident-card-footer">
                  <button
                    className="card-action-btn view-btn"
                    onClick={() => handleViewAccident(accident._id)}
                    title="View full details"
                  >
                    <span className="btn-icon">👁️</span>
                    <span className="btn-text">View</span>
                  </button>

                  <button
                    className="card-action-btn status-btn"
                    onClick={() => {
                      setSelectedAccidentForAction(accident._id);
                      setNewStatus(accident.status);
                      setShowStatusModal(true);
                    }}
                    title="Update status"
                  >
                    <span className="btn-icon">✏️</span>
                    <span className="btn-text">Status</span>
                  </button>

                  {/* Only show Pay button if not already paid */}
                  {!accident.isPaid && accident.paymentStatus !== 'completed' && (
                    <button
                      className="card-action-btn pay-btn"
                      onClick={() => handlePayCompensation(accident)}
                      title={
                        accident.status !== 'approved' 
                          ? 'Accident must be approved first'
                          : 'Initiate compensation payment'
                      }
                      disabled={accident.status !== 'approved'}
                    >
                      <span className="btn-icon">💰</span>
                      <span className="btn-text">Pay</span>
                    </button>
                  )}
                  
                  {/* Show Paid indicator if already paid */}
                  {(accident.isPaid || accident.paymentStatus === 'completed') && (
                    <div className="card-action-btn paid-indicator" style={{
                      background: 'linear-gradient(135deg, #d1fae5 0%, #a7f3d0 100%)',
                      color: '#065f46',
                      border: '2px solid #86efac',
                      cursor: 'default'
                    }}>
                      <span className="btn-icon">✓</span>
                      <span className="btn-text">Paid</span>
                    </div>
                  )}

                  {accident.policyId && (
                    <button
                      className="card-action-btn contract-btn"
                      onClick={() => navigate(`/admin/contracts/${accident.policyId}`)}
                      title="View contract"
                    >
                      <span className="btn-icon">📄</span>
                      <span className="btn-text">Contract</span>
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="pagination">
          <button
            className="pagination-button"
            onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
            disabled={currentPage === 1}
          >
            Previous
          </button>
          
          <span className="pagination-info">
            Page {currentPage} of {totalPages}
          </span>
          
          <button
            className="pagination-button"
            onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
            disabled={currentPage === totalPages}
          >
            Next
          </button>
        </div>
      )}

      {/* Status Change Modal */}
      {showStatusModal && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h3>Change Accident Status</h3>
              <button 
                className="modal-close"
                onClick={() => {
                  setShowStatusModal(false);
                  setSelectedAccidentForAction(null);
                  setStatusChangeReason('');
                  setNewStatus('');
                }}
              >
                ×
              </button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label>New Status:</label>
                <select
                  value={newStatus}
                  onChange={(e) => setNewStatus(e.target.value)}
                  className="status-select"
                >
                  <option value="">Select Status</option>
                  <option value="submitted">Submitted</option>
                  <option value="under_review">Under Review</option>
                  <option value="approved">Approved</option>
                  <option value="rejected">Rejected</option>
                  <option value="closed">Closed</option>
                </select>
              </div>
              <div className="form-group">
                <label>Reason for Change:</label>
                <textarea
                  value={statusChangeReason}
                  onChange={(e) => setStatusChangeReason(e.target.value)}
                  placeholder="Enter reason for status change..."
                  className="reason-textarea"
                  rows="3"
                />
              </div>
            </div>
            <div className="modal-footer">
              <button
                onClick={() => handleStatusChange(selectedAccidentForAction, newStatus, statusChangeReason)}
                disabled={!newStatus}
                className="confirm-btn"
              >
                Update Status
              </button>
              <button
                onClick={() => {
                  setShowStatusModal(false);
                  setSelectedAccidentForAction(null);
                  setStatusChangeReason('');
                  setNewStatus('');
                }}
                className="cancel-btn"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Payment Modal */}
      {showPaymentModal && selectedAccidentForPayment && (
        <InitiatePaymentModal
          onClose={() => {
            setShowPaymentModal(false);
            setSelectedAccidentForPayment(null);
          }}
          onSuccess={handlePaymentSuccess}
          preSelectedAccident={selectedAccidentForPayment}
        />
      )}
    </div>
  );
};

export default AccidentManagement;
