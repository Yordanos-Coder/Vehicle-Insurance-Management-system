import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../../api';
import { getFieldValue } from '../../utils/fieldMapping';
import { toast } from 'react-hot-toast';
import InitiatePaymentModal from '../../components/admin/InitiatePaymentModal';
import '../../styles/AccidentManagement.css';

const AccidentDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [accident, setAccident] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [activeTab, setActiveTab] = useState('overview');
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [viewingImage, setViewingImage] = useState(null);
  const [viewingVideo, setViewingVideo] = useState(null);

  useEffect(() => {
    fetchAccidentDetail();
  }, [id]);

  const fetchAccidentDetail = async () => {
    try {
      setLoading(true);
      
      const response = await api.get(`/admin/accidents/${id}`);

      if (response.data.success) {
        setAccident(response.data.data.accident);
        console.log('Accident data loaded:', response.data.data.accident);
      } else {
        setError('Failed to load accident details');
      }
    } catch (err) {
      console.error('Error fetching accident detail:', err);
      setError(err.response?.data?.error_msg || err.response?.data?.message || 'Failed to load accident details');
    } finally {
      setLoading(false);
    }
  };

  // Helper function to safely get nested values with multiple fallback paths
  const getValue = (obj, ...paths) => {
    for (const path of paths) {
      if (typeof path === 'string') {
        const value = path.split('.').reduce((current, key) => {
          return current && current[key] !== undefined ? current[key] : null;
        }, obj);
        if (value !== null && value !== undefined && value !== '') {
          return value;
        }
      }
    }
    return null;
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

  const handlePayCompensation = () => {
    if (accident.status !== 'approved') {
      toast.error('Accident must be approved before initiating payment');
      return;
    }
    
    if (accident.isPaid || accident.paymentStatus === 'completed') {
      toast.error('This accident has already been paid');
      return;
    }
    
    setShowPaymentModal(true);
  };

  const handlePaymentSuccess = () => {
    toast.success('Payment processed successfully!');
    setShowPaymentModal(false);
    fetchAccidentDetail(); // Refresh accident data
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

  const renderInfoCard = (title, data, icon = '📋') => {
    const hasData = Object.values(data).some(value => value && value !== 'N/A');
    
    return (
      <div className={`info-card ${!hasData ? 'no-data' : ''}`}>
        <div className="card-header">
          <span className="card-icon">{icon}</span>
          <h3>{title}</h3>
        </div>
        <div className="card-content">
          {Object.entries(data).map(([key, value]) => (
            <div key={key} className="info-row">
              <span className="info-label">{key}:</span>
              <span className="info-value">{value || 'N/A'}</span>
            </div>
          ))}
        </div>
      </div>
    );
  };

  const renderEvidenceFiles = () => {
    if (!accident?.evidence) return null;

    const { photos = [], videos = [], documents = [], audioRecordings = [] } = accident.evidence;
    const totalFiles = photos.length + videos.length + documents.length + audioRecordings.length;

    if (totalFiles === 0) {
      return (
        <div className="info-card no-data">
          <div className="card-header">
            <span className="card-icon">📎</span>
            <h3>Evidence Files</h3>
          </div>
          <div className="card-content">
            <p>No evidence files uploaded</p>
          </div>
        </div>
      );
    }

    return (
      <div className="info-card">
        <div className="card-header">
          <span className="card-icon">📎</span>
          <h3>Evidence Files ({totalFiles})</h3>
        </div>
        <div className="card-content">
          {photos.length > 0 && (
            <div className="evidence-section">
              <h4>Photos ({photos.length})</h4>
              <div className="evidence-grid">
                {photos.map((photo, index) => (
                  <div key={index} className="evidence-item">
                    <img 
                      src={photo.url} 
                      alt={photo.displayName || `Photo ${index + 1}`}
                      className="evidence-thumbnail"
                      onError={(e) => {
                        e.target.style.display = 'none';
                        e.target.nextSibling.style.display = 'block';
                      }}
                    />
                    <div className="evidence-placeholder" style={{display: 'none'}}>
                      📷 {photo.displayName || `Photo ${index + 1}`}
                    </div>
                    <p className="evidence-name">{photo.displayName || `Photo ${index + 1}`}</p>
                    <button 
                      className="view-evidence-btn"
                      onClick={() => setViewingImage(photo)}
                      title="View full size"
                    >
                      👁️ View
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {videos.length > 0 && (
            <div className="evidence-section">
              <h4>Videos ({videos.length})</h4>
              <div className="evidence-grid">
                {videos.map((video, index) => (
                  <div key={index} className="evidence-item">
                    <video 
                      src={video.url} 
                      className="evidence-video"
                    />
                    <p className="evidence-name">{video.displayName || `Video ${index + 1}`}</p>
                    <button 
                      className="view-evidence-btn"
                      onClick={() => setViewingVideo(video)}
                      title="View full size"
                    >
                      👁️ View
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {documents.length > 0 && (
            <div className="evidence-section">
              <h4>Documents ({documents.length})</h4>
              <div className="evidence-list">
                {documents.map((doc, index) => (
                  <div key={index} className="evidence-item document-item">
                    <span className="document-icon">📄</span>
                    <a href={doc.url} target="_blank" rel="noopener noreferrer">
                      {doc.displayName || `Document ${index + 1}`}
                    </a>
                  </div>
                ))}
              </div>
            </div>
          )}

          {audioRecordings.length > 0 && (
            <div className="evidence-section">
              <h4>Audio Recordings ({audioRecordings.length})</h4>
              <div className="evidence-list">
                {audioRecordings.map((audio, index) => (
                  <div key={index} className="evidence-item audio-item">
                    <span className="audio-icon">🎵</span>
                    <audio src={audio.url} controls />
                    <p className="evidence-name">{audio.displayName || `Audio ${index + 1}`}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    );
  };

  if (loading) {
    return (
      <div className="accident-detail">
        <div className="loading-container">
          <div className="loading-spinner"></div>
          <p>Loading accident details...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="accident-detail">
        <div className="error-container">
          <div className="error-icon">⚠️</div>
          <h3>Error Loading Accident Details</h3>
          <p>{error}</p>
          <div className="error-actions">
            <button className="retry-button" onClick={fetchAccidentDetail}>
              Retry
            </button>
            <button className="back-button" onClick={() => navigate('/admin/accidents')}>
              Back to List
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!accident) {
    return (
      <div className="accident-detail">
        <div className="error-container">
          <div className="error-icon">📋</div>
          <h3>Accident Not Found</h3>
          <p>The requested accident report could not be found.</p>
          <button className="back-button" onClick={() => navigate('/admin/accidents')}>
            Back to List
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="accident-detail">
      <div className="detail-header">
        <button className="back-button" onClick={() => navigate('/admin/accidents')}>
          ← Back to Accidents
        </button>
        <div className="header-info">
          <h1>Accident Report Details</h1>
          <div className="header-meta">
            <span className="report-number">#{accident.reportNumber || 'N/A'}</span>
            {getStatusBadge(accident.status)}
            {accident.status === 'approved' && !accident.isPaid && accident.paymentStatus !== 'completed' && (
              <button 
                className="pay-button"
                onClick={handlePayCompensation}
                style={{
                  marginLeft: '10px',
                  padding: '8px 16px',
                  backgroundColor: '#f59e0b',
                  color: 'white',
                  border: 'none',
                  borderRadius: '6px',
                  cursor: 'pointer',
                  fontWeight: '600',
                  fontSize: '14px',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px'
                }}
              >
                💰 Pay Compensation
              </button>
            )}
            {(accident.isPaid || accident.paymentStatus === 'completed') && (
              <span 
                style={{
                  marginLeft: '10px',
                  padding: '8px 16px',
                  backgroundColor: '#10b981',
                  color: 'white',
                  borderRadius: '6px',
                  fontWeight: '600',
                  fontSize: '14px',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px'
                }}
              >
                ✓ Paid
              </span>
            )}
          </div>
        </div>
      </div>

      <div className="detail-tabs">
        <button 
          className={`tab-button ${activeTab === 'overview' ? 'active' : ''}`}
          onClick={() => setActiveTab('overview')}
        >
          Overview
        </button>
        <button 
          className={`tab-button ${activeTab === 'details' ? 'active' : ''}`}
          onClick={() => setActiveTab('details')}
        >
          Accident Details
        </button>
        
        <button 
          className={`tab-button ${activeTab === 'evidence' ? 'active' : ''}`}
          onClick={() => setActiveTab('evidence')}
        >
          Evidence
        </button>
      </div>

      <div className="detail-content">
        {activeTab === 'overview' && (
          <div className="overview-tab">
            <div className="cards-grid">
              {renderInfoCard('Customer Information', {
                'Full Name': accident.customerFullName || accident.policyHolderName,
                'Email': accident.customerEmail || accident.policyHolderEmail,
                'Phone': accident.customerPhone || accident.policyHolderPhone,
                'Age': accident.policyHolderAge,
                'Gender': accident.policyHolderSex,
                'Address': accident.policyHolderAddress,
                'Occupation': accident.policyHolderOccupation
              }, '👤')}

              {renderInfoCard('Vehicle Information', {
                'Make': accident.insuredVehicle?.make || accident.vehicleMake,
                'Model': accident.insuredVehicle?.model || accident.vehicleModel,
                'Year of Manufacture': accident.insuredVehicle?.yearOfManufacture || accident.vehicleYear,
                'Color': accident.insuredVehicle?.color || accident.vehicleColor,
                'Registration Number': accident.insuredVehicle?.registrationNumber || accident.plateNumber || accident.vehiclePlate,
                'Policy Number': accident.insuredVehicle?.policyNumber || accident.policyNumber,
                'Engine Number': accident.insuredVehicle?.engineNumber || accident.engineNumber,
                'Chassis Number': accident.insuredVehicle?.chassisNumber || accident.chassisNumber,
                'Horse Power': accident.insuredVehicle?.horsePower,
                'Vehicle Value': accident.vehicleValue ? `$${accident.vehicleValue.toLocaleString()}` : null
              }, '🚗')}

              {renderInfoCard('Driver Information', {
                'Driver Name': accident.driverName,
                'Age': accident.driverAge,
                'Gender': accident.driverSex,
                'Phone': accident.driverPhone,
                'License Number': accident.driverLicenseNumber,
                'License Type': accident.driverLicenseType,
                'Driving Experience (Years)': accident.driverExperience,
                'Relationship': accident.driverRelationship
              }, '🪪')}

              {renderInfoCard('Incident Summary', {
                'Date': formatDate(accident.incidentDate || accident.accidentDate),
                'Time': accident.incidentTime || accident.reportTime,
                'Location': accident.locationText || accident.location,
                'Reported By': accident.reportedBy,
                'Report Date': formatDateTime(accident.reportDate),
                'Severity': accident.severity || accident.damageSeverity,
                'Description': accident.description
              }, '📍')}
            </div>
          </div>
        )}

        {activeTab === 'details' && (
          <div className="details-tab">
            <div className="cards-grid">
              {renderInfoCard('Accident Details', {
                'How did the accident happen?': accident.accidentDetails?.howDidAccidentHappen,
                'What was the speed of vehicle?': accident.accidentDetails?.whatWasTheSpeedOfVehicle,
                'Was you at fault?': accident.accidentDetails?.wasYouAtFault,
                'Were you alone?': accident.accidentDetails?.wereYouAlone,
                'How many passengers?': accident.accidentDetails?.howManyPassengers,
                'Was there any injury?': accident.accidentDetails?.wasThereAnyInjury,
                'Nature of injury': accident.accidentDetails?.natureOfInjury,
                'Was vehicle damaged?': accident.accidentDetails?.wasVehicleDamaged,
                'Extent of damage': accident.accidentDetails?.extentOfDamage,
                'Brake Functionality': accident.accidentDetails?.brakeFunctionality,
                'Were you in vehicle': accident.accidentDetails?.wereYouInVehicle
              }, '🚨')}

              {renderInfoCard('Environmental Conditions', {
                'Weather Condition': accident.accidentDetails?.weatherConditions,
                'Temperature': accident.weather?.temperature,
                'Visibility': accident.weather?.visibility,
                'Road Surface': accident.accidentDetails?.roadConditions,
                'Lighting': accident.weather?.lighting,
                'Road Type': accident.location?.roadType,
                'Intersection': accident.location?.intersection ? 'Yes' : 'No',
                'Traffic Signals': accident.accidentDetails?.trafficSignals,
                'Nearest Landmark': accident.location?.nearestLandmark
              }, '🌤️')}


              {renderInfoCard('Vehicle Technical Details', {
                'Body Type': accident.vehicleBodyType || accident.insuredVehicle?.bodyType,
                'Engine Capacity': accident.vehicleEngineCapacity || accident.insuredVehicle?.engineCapacity,
                'Horse Power': accident.vehicleHorsePower || accident.insuredVehicle?.horsePower,
                'Fuel Type': accident.vehicleFuelType || accident.insuredVehicle?.fuelType,
                'Seating Capacity': accident.vehicleSeatingCapacity || accident.insuredVehicle?.seatingCapacity,
                'Sum Insured': accident.vehicleSumInsured ? `${accident.vehicleSumInsured.toLocaleString()}` : null,
                'VIN': accident.vehicleVin || accident.primaryVehicle?.vin,
                'Owner Name': accident.vehicleOwnerName || accident.primaryVehicle?.ownerName,
                'Owner Phone': accident.vehicleOwnerPhone || accident.primaryVehicle?.ownerPhone
              }, '🔧')}
            </div>
          </div>
        )}

        

        

        {activeTab === 'evidence' && (
          <div className="evidence-tab">
            {renderEvidenceFiles()}
          </div>
        )}
      </div>

      {/* Payment Modal */}
      {showPaymentModal && accident && (
        <InitiatePaymentModal
          onClose={() => setShowPaymentModal(false)}
          onSuccess={handlePaymentSuccess}
          preSelectedAccident={accident}
        />
      )}

      {/* Image Viewer Modal */}
      {viewingImage && (
        <div className="evidence-modal" onClick={() => setViewingImage(null)}>
          <div className="evidence-modal-content" onClick={(e) => e.stopPropagation()}>
            <button className="evidence-modal-close" onClick={() => setViewingImage(null)}>
              ✕
            </button>
            <img 
              src={viewingImage.url} 
              alt={viewingImage.displayName || 'Evidence Photo'}
              className="evidence-modal-image"
            />
            <div className="evidence-modal-footer">
              <p>{viewingImage.displayName || 'Evidence Photo'}</p>
              <a 
                href={viewingImage.url} 
                download 
                target="_blank" 
                rel="noopener noreferrer"
                className="evidence-download-btn"
              >
                📥 Download
              </a>
            </div>
          </div>
        </div>
      )}

      {/* Video Viewer Modal */}
      {viewingVideo && (
        <div className="evidence-modal" onClick={() => setViewingVideo(null)}>
          <div className="evidence-modal-content" onClick={(e) => e.stopPropagation()}>
            <button className="evidence-modal-close" onClick={() => setViewingVideo(null)}>
              ✕
            </button>
            <video 
              src={viewingVideo.url} 
              controls
              autoPlay
              className="evidence-modal-video"
            />
            <div className="evidence-modal-footer">
              <p>{viewingVideo.displayName || 'Evidence Video'}</p>
              <a 
                href={viewingVideo.url} 
                download 
                target="_blank" 
                rel="noopener noreferrer"
                className="evidence-download-btn"
              >
                📥 Download
              </a>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AccidentDetail;
