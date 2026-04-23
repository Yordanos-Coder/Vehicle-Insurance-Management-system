import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../../api';
import '../../styles/AccidentManagement.css';

const CompensationPaymentDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [payment, setPayment] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetchPaymentDetail();
  }, [id]);

  const fetchPaymentDetail = async () => {
    try {
      setLoading(true);
      const response = await api.get(`/compensation-payments/${id}`);

      if (response.data.success) {
        setPayment(response.data.data);
      } else {
        setError('Failed to load payment details');
      }
    } catch (err) {
      console.error('Error fetching payment detail:', err);
      setError(err.response?.data?.message || 'Failed to load payment details');
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (dateString) => {
    if (!dateString) return 'N/A';
    try {
      return new Date(dateString).toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });
    } catch {
      return 'Invalid Date';
    }
  };

  const formatCurrency = (amount) => {
    if (!amount && amount !== 0) return 'ETB 0.00';
    return `ETB ${parseFloat(amount).toLocaleString('en-US', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    })}`;
  };

  const getStatusBadge = (status) => {
    const statusClasses = {
      'pending': 'status-submitted',
      'processing': 'status-review',
      'completed': 'status-approved',
      'failed': 'status-rejected',
      'cancelled': 'status-closed'
    };

    return (
      <span className={`status-badge ${statusClasses[status] || 'status-default'}`}>
        {status?.toUpperCase() || 'UNKNOWN'}
      </span>
    );
  };

  if (loading) {
    return (
      <div className="accident-detail">
        <div className="loading-container">
          <div className="loading-spinner"></div>
          <p>Loading payment details...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="accident-detail">
        <div className="error-container">
          <div className="error-icon">⚠️</div>
          <h3>Error Loading Payment Details</h3>
          <p>{error}</p>
          <div className="error-actions">
            <button className="retry-button" onClick={fetchPaymentDetail}>
              Retry
            </button>
            <button className="back-button" onClick={() => navigate('/admin/accidents')}>
              Back to Accidents
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!payment) {
    return (
      <div className="accident-detail">
        <div className="error-container">
          <div className="error-icon">💳</div>
          <h3>Payment Not Found</h3>
          <p>The requested payment could not be found.</p>
          <button className="back-button" onClick={() => navigate('/admin/accidents')}>
            Back to Accidents
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="accident-detail">
      <div className="detail-header">
        <button className="back-button" onClick={() => navigate(-1)}>
          ← Back
        </button>
        <div className="header-info">
          <h1>Compensation Payment Details</h1>
          <div className="header-meta">
            <span className="report-number">#{payment.transactionReference || payment._id?.slice(-8)}</span>
            {getStatusBadge(payment.status)}
          </div>
        </div>
      </div>

      <div className="detail-content">
        <div className="overview-tab">
          <div className="cards-grid">
            <div className="info-card">
              <div className="card-header">
                <span className="card-icon">💰</span>
                <h3>Payment Information</h3>
              </div>
              <div className="card-content">
                <div className="info-row">
                  <span className="info-label">Transaction Reference:</span>
                  <span className="info-value">{payment.transactionReference || 'N/A'}</span>
                </div>
                <div className="info-row">
                  <span className="info-label">Chapa Transaction ID:</span>
                  <span className="info-value">{payment.chapaTransactionId || 'N/A'}</span>
                </div>
                <div className="info-row">
                  <span className="info-label">Status:</span>
                  <span className="info-value">{getStatusBadge(payment.status)}</span>
                </div>
                <div className="info-row">
                  <span className="info-label">Payment Method:</span>
                  <span className="info-value">{payment.paymentMethod || 'N/A'}</span>
                </div>
                <div className="info-row">
                  <span className="info-label">Created At:</span>
                  <span className="info-value">{formatDate(payment.createdAt)}</span>
                </div>
                {payment.completedAt && (
                  <div className="info-row">
                    <span className="info-label">Completed At:</span>
                    <span className="info-value">{formatDate(payment.completedAt)}</span>
                  </div>
                )}
              </div>
            </div>

            <div className="info-card">
              <div className="card-header">
                <span className="card-icon">💵</span>
                <h3>Amount Breakdown</h3>
              </div>
              <div className="card-content">
                <div className="info-row">
                  <span className="info-label">Gross Amount:</span>
                  <span className="info-value">{formatCurrency(payment.amount?.grossAmount)}</span>
                </div>
                <div className="info-row">
                  <span className="info-label">Tax Amount:</span>
                  <span className="info-value">{formatCurrency(payment.amount?.tax?.amount)}</span>
                </div>
                <div className="info-row">
                  <span className="info-label">Tax Rate:</span>
                  <span className="info-value">{payment.amount?.tax?.rate ? `${payment.amount.tax.rate}%` : 'N/A'}</span>
                </div>
                <div className="info-row">
                  <span className="info-label">Net Payable Amount:</span>
                  <span className="info-value" style={{ fontWeight: 'bold', fontSize: '1.1em', color: '#10b981' }}>
                    {formatCurrency(payment.amount?.netPayableAmount)}
                  </span>
                </div>
              </div>
            </div>

            <div className="info-card">
              <div className="card-header">
                <span className="card-icon">👤</span>
                <h3>Recipient Information</h3>
              </div>
              <div className="card-content">
                <div className="info-row">
                  <span className="info-label">Full Name:</span>
                  <span className="info-value">{payment.recipient?.fullName || 'N/A'}</span>
                </div>
                <div className="info-row">
                  <span className="info-label">Email:</span>
                  <span className="info-value">{payment.recipient?.email || 'N/A'}</span>
                </div>
                <div className="info-row">
                  <span className="info-label">Phone:</span>
                  <span className="info-value">{payment.recipient?.phone || 'N/A'}</span>
                </div>
                <div className="info-row">
                  <span className="info-label">Bank Name:</span>
                  <span className="info-value">{payment.recipient?.bankDetails?.bankName || 'N/A'}</span>
                </div>
                <div className="info-row">
                  <span className="info-label">Account Number:</span>
                  <span className="info-value">{payment.recipient?.bankDetails?.accountNumber || 'N/A'}</span>
                </div>
              </div>
            </div>

            <div className="info-card">
              <div className="card-header">
                <span className="card-icon">📋</span>
                <h3>Related Information</h3>
              </div>
              <div className="card-content">
                <div className="info-row">
                  <span className="info-label">Accident Report ID:</span>
                  <span className="info-value">
                    {payment.accidentReportId ? (
                      <button
                        className="view-button"
                        onClick={() => navigate(`/admin/accidents/${payment.accidentReportId}`)}
                        style={{ padding: '4px 8px', fontSize: '11px' }}
                      >
                        View Accident
                      </button>
                    ) : 'N/A'}
                  </span>
                </div>
                <div className="info-row">
                  <span className="info-label">Policy ID:</span>
                  <span className="info-value">{payment.policyId || 'N/A'}</span>
                </div>
                <div className="info-row">
                  <span className="info-label">Claim ID:</span>
                  <span className="info-value">{payment.claimId || 'N/A'}</span>
                </div>
                <div className="info-row">
                  <span className="info-label">Initiated By:</span>
                  <span className="info-value">{payment.initiatedBy?.name || payment.initiatedBy || 'N/A'}</span>
                </div>
                {payment.approvedBy && (
                  <div className="info-row">
                    <span className="info-label">Approved By:</span>
                    <span className="info-value">{payment.approvedBy?.name || payment.approvedBy}</span>
                  </div>
                )}
              </div>
            </div>

            {payment.notes && (
              <div className="info-card">
                <div className="card-header">
                  <span className="card-icon">📝</span>
                  <h3>Notes</h3>
                </div>
                <div className="card-content">
                  <div className="info-row">
                    <span className="info-value">{payment.notes}</span>
                  </div>
                </div>
              </div>
            )}

            {payment.chapaResponse && (
              <div className="info-card">
                <div className="card-header">
                  <span className="card-icon">🔗</span>
                  <h3>Chapa Response</h3>
                </div>
                <div className="card-content">
                  <div className="info-row">
                    <span className="info-label">Checkout URL:</span>
                    <span className="info-value">
                      {payment.chapaResponse.checkout_url ? (
                        <a 
                          href={payment.chapaResponse.checkout_url} 
                          target="_blank" 
                          rel="noopener noreferrer"
                          style={{ color: '#3b82f6', textDecoration: 'underline' }}
                        >
                          Open Payment Link
                        </a>
                      ) : 'N/A'}
                    </span>
                  </div>
                  <div className="info-row">
                    <span className="info-label">Message:</span>
                    <span className="info-value">{payment.chapaResponse.message || 'N/A'}</span>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default CompensationPaymentDetail;
