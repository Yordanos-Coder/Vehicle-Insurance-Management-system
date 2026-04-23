import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../../api';
import '../../styles/AccidentManagement.css';

const ContractDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [contract, setContract] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetchContractDetail();
  }, [id]);

  const fetchContractDetail = async () => {
    try {
      setLoading(true);
      const response = await api.get(`/contracts/${id}`);

      if (response.data.success) {
        setContract(response.data.data);
      } else {
        setError('Failed to load contract details');
      }
    } catch (err) {
      console.error('Error fetching contract detail:', err);
      setError(err.response?.data?.message || 'Failed to load contract details');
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
        day: 'numeric'
      });
    } catch {
      return 'Invalid Date';
    }
  };

  const formatCurrency = (amount) => {
    if (!amount) return 'ETB 0.00';
    return `ETB ${parseFloat(amount).toLocaleString('en-US', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    })}`;
  };

  const getStatusBadge = (status) => {
    const statusClasses = {
      'draft': 'status-draft',
      'pending': 'status-submitted',
      'approved': 'status-approved',
      'active': 'status-approved',
      'rejected': 'status-rejected',
      'expired': 'status-closed',
      'cancelled': 'status-rejected'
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
          <p>Loading contract details...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="accident-detail">
        <div className="error-container">
          <div className="error-icon">⚠️</div>
          <h3>Error Loading Contract Details</h3>
          <p>{error}</p>
          <div className="error-actions">
            <button className="retry-button" onClick={fetchContractDetail}>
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

  if (!contract) {
    return (
      <div className="accident-detail">
        <div className="error-container">
          <div className="error-icon">📋</div>
          <h3>Contract Not Found</h3>
          <p>The requested contract could not be found.</p>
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
          <h1>Contract Details</h1>
          <div className="header-meta">
            <span className="report-number">#{contract.contractNumber || contract._id?.slice(-8)}</span>
            {getStatusBadge(contract.status)}
          </div>
        </div>
      </div>

      <div className="detail-content">
        <div className="overview-tab">
          <div className="cards-grid">
            <div className="info-card">
              <div className="card-header">
                <span className="card-icon">👤</span>
                <h3>Customer Information</h3>
              </div>
              <div className="card-content">
                <div className="info-row">
                  <span className="info-label">Full Name:</span>
                  <span className="info-value">{contract.customerInfo?.fullName || 'N/A'}</span>
                </div>
                <div className="info-row">
                  <span className="info-label">Email:</span>
                  <span className="info-value">{contract.customerInfo?.email || 'N/A'}</span>
                </div>
                <div className="info-row">
                  <span className="info-label">Phone:</span>
                  <span className="info-value">{contract.customerInfo?.phone || 'N/A'}</span>
                </div>
                <div className="info-row">
                  <span className="info-label">Address:</span>
                  <span className="info-value">{contract.customerInfo?.address || 'N/A'}</span>
                </div>
              </div>
            </div>

            <div className="info-card">
              <div className="card-header">
                <span className="card-icon">🚗</span>
                <h3>Vehicle Information</h3>
              </div>
              <div className="card-content">
                <div className="info-row">
                  <span className="info-label">Make & Model:</span>
                  <span className="info-value">
                    {contract.vehicleDetails?.make} {contract.vehicleDetails?.model}
                  </span>
                </div>
                <div className="info-row">
                  <span className="info-label">Year:</span>
                  <span className="info-value">{contract.vehicleDetails?.year || 'N/A'}</span>
                </div>
                <div className="info-row">
                  <span className="info-label">Plate Number:</span>
                  <span className="info-value">{contract.vehicleDetails?.plateNumber || 'N/A'}</span>
                </div>
                <div className="info-row">
                  <span className="info-label">Chassis Number:</span>
                  <span className="info-value">{contract.vehicleDetails?.chassisNumber || 'N/A'}</span>
                </div>
                <div className="info-row">
                  <span className="info-label">Engine Number:</span>
                  <span className="info-value">{contract.vehicleDetails?.engineNumber || 'N/A'}</span>
                </div>
              </div>
            </div>

            <div className="info-card">
              <div className="card-header">
                <span className="card-icon">📄</span>
                <h3>Policy Information</h3>
              </div>
              <div className="card-content">
                <div className="info-row">
                  <span className="info-label">Policy Type:</span>
                  <span className="info-value">{contract.policyType || 'N/A'}</span>
                </div>
                <div className="info-row">
                  <span className="info-label">Coverage Type:</span>
                  <span className="info-value">{contract.coverageType || 'N/A'}</span>
                </div>
                <div className="info-row">
                  <span className="info-label">Start Date:</span>
                  <span className="info-value">{formatDate(contract.startDate)}</span>
                </div>
                <div className="info-row">
                  <span className="info-label">End Date:</span>
                  <span className="info-value">{formatDate(contract.endDate)}</span>
                </div>
                <div className="info-row">
                  <span className="info-label">Duration:</span>
                  <span className="info-value">{contract.duration || 'N/A'} months</span>
                </div>
              </div>
            </div>

            <div className="info-card">
              <div className="card-header">
                <span className="card-icon">💰</span>
                <h3>Financial Information</h3>
              </div>
              <div className="card-content">
                <div className="info-row">
                  <span className="info-label">Premium Amount:</span>
                  <span className="info-value">{formatCurrency(contract.premiumAmount)}</span>
                </div>
                <div className="info-row">
                  <span className="info-label">Sum Insured:</span>
                  <span className="info-value">{formatCurrency(contract.sumInsured)}</span>
                </div>
                <div className="info-row">
                  <span className="info-label">Payment Status:</span>
                  <span className="info-value">{contract.paymentStatus || 'N/A'}</span>
                </div>
                <div className="info-row">
                  <span className="info-label">Payment Method:</span>
                  <span className="info-value">{contract.paymentMethod || 'N/A'}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ContractDetail;
