import React, { useState, useEffect, useCallback } from 'react';
import { 
  FaFileUpload, 
  FaDownload, 
  FaEye, 
  FaTrash, 
  FaFilePdf, 
  FaFileImage, 
  FaFileWord, 
  FaFile,
  FaCalendarAlt,
  FaClock,
  FaExclamationTriangle,
  FaCheckCircle,
  FaTimesCircle,
  FaInfoCircle
} from 'react-icons/fa';
import axios from 'axios';
import { API_BASE } from '../../api/auth';

const DocumentManager = ({ policyId, claimId, type = 'policy' }) => {
  const [documents, setDocuments] = useState([]);
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [selectedFiles, setSelectedFiles] = useState([]);
  const [documentType, setDocumentType] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const documentTypes = {
    policy: {
      'insurance_certificate': 'Insurance Certificate',
      'policy_document': 'Policy Document',
      'payment_receipt': 'Payment Receipt',
      'renewal_notice': 'Renewal Notice',
      'amendment': 'Policy Amendment',
      'cancellation': 'Cancellation Document'
    },
    claim: {
      'accident_report': 'Accident Report',
      'police_report': 'Police Report',
      'damage_photos': 'Damage Photos',
      'repair_estimate': 'Repair Estimate',
      'medical_report': 'Medical Report',
      'witness_statement': 'Witness Statement',
      'driving_license': 'Driving License',
      'vehicle_registration': 'Vehicle Registration',
      'third_party_info': 'Third Party Information'
    }
  };
  const accidentReportingGuidelines = {
    immediate: {
      title: 'Immediate Actions (0-24 hours)',
      priority: 'critical',
      items: [
        'Ensure safety of all parties involved',
        'Call emergency services if injuries occurred',
        'Take photos of the accident scene and vehicle damage',
        'Exchange information with other parties',
        'Contact police if required by law',
        'Notify your insurance company immediately'
      ]
    },
    within48hours: {
      title: 'Within 48 Hours',
      priority: 'high',
      items: [
        'File formal accident report with insurance company',
        'Submit police report if available',
        'Gather witness statements and contact information',
        'Document all damages with detailed photos',
        'Obtain medical reports if injuries occurred',
        'Keep all receipts for towing, rental car, etc.'
      ]
    },
    within7days: {
      title: 'Within 7 Days',
      priority: 'medium',
      items: [
        'Submit all required documentation',
        'Provide repair estimates from authorized garages',
        'Complete claim forms with accurate information',
        'Follow up on claim status',
        'Cooperate with insurance adjuster inspection'
      ]
    },
    ongoing: {
      title: 'Ongoing Requirements',
      priority: 'low',
      items: [
        'Keep detailed records of all communications',
        'Maintain copies of all submitted documents',
        'Report any changes in circumstances',
        'Attend scheduled appointments with adjusters',
        'Provide additional information as requested'
      ]
    }
  };

  const fetchDocuments = useCallback(async () => {
    if (!policyId && !claimId) return;
    
    setLoading(true);
    try {
      const token = JSON.parse(localStorage.getItem('user'))?.token;
      const endpoint = type === 'claim' 
        ? `${API_BASE}/api/claims/${claimId}/documents`
        : `${API_BASE}/api/policies/${policyId}/documents`;
      
      const response = await axios.get(endpoint, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      setDocuments(response.data.documents || []);
    } catch (error) {
      setError('Failed to load documents');
    } finally {
      setLoading(false);
    }
  }, [policyId, claimId, type]);

  useEffect(() => {
    fetchDocuments();
  }, [fetchDocuments]);

  const handleFileSelect = (event) => {
    const files = Array.from(event.target.files);
    setSelectedFiles(files);
  };

  const handleUpload = async () => {
    if (selectedFiles.length === 0 || !documentType) {
      setError('Please select files and document type');
      return;
    }

    setUploading(true);
    setError('');
    setSuccess('');

    try {
      const token = JSON.parse(localStorage.getItem('user'))?.token;
      const formData = new FormData();
      
      selectedFiles.forEach(file => {
        formData.append('documents', file);
      });
      formData.append('documentType', documentType);
      formData.append('entityId', policyId || claimId);
      formData.append('entityType', type);

      const endpoint = `${API_BASE}/api/documents/upload`;
      
      await axios.post(endpoint, formData, {
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'multipart/form-data'
        }
      });

      setSuccess('Documents uploaded successfully');
      setSelectedFiles([]);
      setDocumentType('');
      fetchDocuments();
    } catch (error) {
      setError(error.response?.data?.message || 'Failed to upload documents');
    } finally {
      setUploading(false);
    }
  };

  const handleDownload = async (documentId, filename) => {
    try {
      const token = JSON.parse(localStorage.getItem('user'))?.token;
      const response = await axios.get(`${API_BASE}/api/documents/${documentId}/download`, {
        headers: { Authorization: `Bearer ${token}` },
        responseType: 'blob'
      });

      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', filename);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (error) {
      setError('Failed to download document');
    }
  };

  const handleDelete = async (documentId) => {
    if (!window.confirm('Are you sure you want to delete this document?')) return;

    try {
      const token = JSON.parse(localStorage.getItem('user'))?.token;
      await axios.delete(`${API_BASE}/api/documents/${documentId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });

      setSuccess('Document deleted successfully');
      fetchDocuments();
    } catch (error) {
      setError('Failed to delete document');
    }
  };

  const getFileIcon = (filename) => {
    const extension = filename.split('.').pop().toLowerCase();
    switch (extension) {
      case 'pdf': return <FaFilePdf className="text-red-500" />;
      case 'jpg': case 'jpeg': case 'png': case 'gif': return <FaFileImage className="text-blue-500" />;
      case 'doc': case 'docx': return <FaFileWord className="text-blue-600" />;
      default: return <FaFile className="text-gray-500" />;
    }
  };

  const getPriorityColor = (priority) => {
    switch (priority) {
      case 'critical': return 'text-red-600 bg-red-50 border-red-200';
      case 'high': return 'text-orange-600 bg-orange-50 border-orange-200';
      case 'medium': return 'text-yellow-600 bg-yellow-50 border-yellow-200';
      case 'low': return 'text-green-600 bg-green-50 border-green-200';
      default: return 'text-gray-600 bg-gray-50 border-gray-200';
    }
  };

  const getPriorityIcon = (priority) => {
    switch (priority) {
      case 'critical': return <FaExclamationTriangle className="text-red-500" />;
      case 'high': return <FaTimesCircle className="text-orange-500" />;
      case 'medium': return <FaClock className="text-yellow-500" />;
      case 'low': return <FaCheckCircle className="text-green-500" />;
      default: return <FaInfoCircle className="text-gray-500" />;
    }
  };

  return (
    <div className="space-y-6">
      {/* Accident Reporting Guidelines for Claims */}
      {type === 'claim' && (
        <div className="bg-gradient-to-r from-blue-50 to-indigo-50 p-6 rounded-2xl border border-blue-200">
          <h3 className="text-xl font-bold text-gray-900 mb-4 flex items-center gap-2">
            <FaInfoCircle className="text-blue-500" />
            Accident Reporting Timeline & Requirements
          </h3>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {Object.entries(accidentReportingGuidelines).map(([key, guideline]) => (
              <div key={key} className={`p-4 rounded-xl border-2 ${getPriorityColor(guideline.priority)}`}>
                <div className="flex items-center gap-2 mb-3">
                  {getPriorityIcon(guideline.priority)}
                  <h4 className="font-semibold text-lg">{guideline.title}</h4>
                </div>
                <ul className="space-y-2">
                  {guideline.items.map((item, index) => (
                    <li key={index} className="flex items-start gap-2 text-sm">
                      <span className="w-2 h-2 bg-current rounded-full mt-2 flex-shrink-0"></span>
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Document Upload Section */}
      <div className="bg-white p-6 rounded-2xl shadow-lg border border-gray-100">
        <h3 className="text-xl font-bold text-gray-900 mb-4 flex items-center gap-2">
          <FaFileUpload className="text-blue-500" />
          Upload Documents
        </h3>

        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Document Type
            </label>
            <select
              value={documentType}
              onChange={(e) => setDocumentType(e.target.value)}
              className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="">Select document type</option>
              {Object.entries(documentTypes[type] || {}).map(([key, label]) => (
                <option key={key} value={key}>{label}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Select Files
            </label>
            <input
              type="file"
              multiple
              onChange={handleFileSelect}
              className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              accept=".pdf,.jpg,.jpeg,.png,.doc,.docx"
            />
            {selectedFiles.length > 0 && (
              <div className="mt-2">
                <p className="text-sm text-gray-600">Selected files:</p>
                <ul className="text-sm text-gray-800">
                  {selectedFiles.map((file, index) => (
                    <li key={index} className="flex items-center gap-2">
                      {getFileIcon(file.name)}
                      {file.name} ({(file.size / 1024 / 1024).toFixed(2)} MB)
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          <button
            onClick={handleUpload}
            disabled={uploading || selectedFiles.length === 0 || !documentType}
            className="w-full bg-blue-600 text-white py-3 px-4 rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors font-medium"
          >
            {uploading ? 'Uploading...' : 'Upload Documents'}
          </button>
        </div>
      </div>

      {/* Messages */}
      {error && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4 flex items-center gap-2">
          <FaTimesCircle className="text-red-500" />
          <span className="text-red-800">{error}</span>
        </div>
      )}

      {success && (
        <div className="bg-green-50 border border-green-200 rounded-lg p-4 flex items-center gap-2">
          <FaCheckCircle className="text-green-500" />
          <span className="text-green-800">{success}</span>
        </div>
      )}

      {/* Documents List */}
      <div className="bg-white p-6 rounded-2xl shadow-lg border border-gray-100">
        <h3 className="text-xl font-bold text-gray-900 mb-4">
          Uploaded Documents ({documents.length})
        </h3>

        {loading ? (
          <div className="flex justify-center py-8">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
          </div>
        ) : documents.length === 0 ? (
          <div className="text-center py-8 text-gray-500">
            <FaFile className="w-12 h-12 mx-auto mb-3 text-gray-300" />
            <p>No documents uploaded yet</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {documents.map((doc) => (
              <div key={doc._id} className="border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow">
                <div className="flex items-start justify-between mb-3">
                  <div className="flex items-center gap-2">
                    {getFileIcon(doc.filename)}
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-gray-900 truncate">{doc.originalName}</p>
                      <p className="text-sm text-gray-500">{documentTypes[type][doc.documentType] || doc.documentType}</p>
                    </div>
                  </div>
                </div>

                <div className="text-xs text-gray-500 mb-3">
                  <div className="flex items-center gap-1 mb-1">
                    <FaCalendarAlt />
                    <span>Uploaded: {new Date(doc.uploadedAt).toLocaleDateString()}</span>
                  </div>
                  <div>Size: {(doc.size / 1024 / 1024).toFixed(2)} MB</div>
                </div>

                <div className="flex gap-2">
                  <button
                    onClick={() => handleDownload(doc._id, doc.originalName)}
                    className="flex-1 bg-blue-600 text-white py-2 px-3 rounded-lg hover:bg-blue-700 transition-colors text-sm font-medium flex items-center justify-center gap-1"
                  >
                    <FaDownload />
                    Download
                  </button>
                  <button
                    onClick={() => handleDelete(doc._id)}
                    className="bg-red-600 text-white py-2 px-3 rounded-lg hover:bg-red-700 transition-colors text-sm font-medium"
                  >
                    <FaTrash />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default DocumentManager;
