/**
 * Accident Data Mapping Utilities
 * Handles data mapping and field resolution for accident reports
 */

import { getFieldValue, createFileUrls, formatFileSize, getFileType } from './fieldMapping';

/**
 * Enhanced field value getter with comprehensive mapping
 */
export const getAccidentFieldValue = (accident, fieldName) => {
  if (!accident) return null;
  
  // Direct field access first
  if (accident[fieldName] !== undefined && accident[fieldName] !== null && accident[fieldName] !== '') {
    return accident[fieldName];
  }
  
  // Use standardized field mapping
  const value = getFieldValue(accident, fieldName);
  if (value !== null) return value;
  
  // Additional custom mappings for accident-specific fields
  const customMappings = {
    // Customer information with multiple fallback paths
    policyHolderName: [
      a => a.policyHolderName,
      a => a.customerFullName,
      a => a.customerName,
      a => a.customer?.fullName,
      a => a.customerId?.fullName,
      a => a.policyHolder?.name,
      a => a.reportedBy,
      a => a.userId?.fullName,
      a => a.user?.fullName,
      a => a.customerId?.personalInfo ? `${a.customerId.personalInfo.firstName || ''} ${a.customerId.personalInfo.lastName || ''}`.trim() : null,
      a => a.userId?.personalInfo ? `${a.userId.personalInfo.firstName || ''} ${a.userId.personalInfo.lastName || ''}`.trim() : null
    ],
    
    policyHolderPhone: [
      a => a.policyHolderPhone,
      a => a.customerPhone,
      a => a.customer?.phone,
      a => a.customerId?.phone,
      a => a.policyHolder?.phone,
      a => a.userId?.phone,
      a => a.user?.phone,
      a => a.customerId?.personalInfo?.phone,
      a => a.userId?.personalInfo?.phone
    ],
    
    policyHolderEmail: [
      a => a.policyHolderEmail,
      a => a.customerEmail,
      a => a.customer?.email,
      a => a.customerId?.email,
      a => a.policyHolder?.email,
      a => a.userId?.email,
      a => a.user?.email
    ],

    policyHolderAge: [
      a => a.policyHolderAge,
      a => a.policyHolder?.age
    ],

    policyHolderSex: [
      a => a.policyHolderSex,
      a => a.policyHolder?.sex
    ],

    policyHolderAddress: [
      a => a.policyHolderAddress,
      a => a.policyHolder?.address
    ],

    policyHolderOccupation: [
      a => a.policyHolderOccupation,
      a => a.policyHolder?.occupation
    ],

    policyHolderIdNumber: [
      a => a.policyHolderIdNumber,
      a => a.policyHolder?.idNumber
    ],
    
    // Vehicle information with comprehensive fallbacks
    vehicleMake: [
      a => a.vehicleMake,
      a => a.insuredVehicle?.make,
      a => a.primaryVehicle?.make,
      a => a.vehicleId?.make,
      a => a.vehicle?.make
    ],

    vehicleModel: [
      a => a.vehicleModel,
      a => a.insuredVehicle?.model,
      a => a.primaryVehicle?.model,
      a => a.vehicleId?.model,
      a => a.vehicle?.model
    ],

    vehicleYear: [
      a => a.vehicleYear,
      a => a.insuredVehicle?.yearOfManufacture,
      a => a.insuredVehicle?.year,
      a => a.primaryVehicle?.year,
      a => a.vehicleId?.year,
      a => a.vehicle?.year
    ],

    vehicleColor: [
      a => a.vehicleColor,
      a => a.insuredVehicle?.color,
      a => a.primaryVehicle?.color,
      a => a.vehicleId?.color,
      a => a.vehicle?.color
    ],

    plateNumber: [
      a => a.plateNumber,
      a => a.vehiclePlate,
      a => a.insuredVehicle?.registrationNumber,
      a => a.primaryVehicle?.plateNumber,
      a => a.vehicleId?.plateNumber,
      a => a.vehicle?.plateNumber
    ],

    policyNumber: [
      a => a.policyNumber,
      a => a.insuredVehicle?.policyNumber,
      a => a.primaryVehicle?.policyNumber,
      a => a.policyId?.policyNumber,
      a => a.policy?.policyNumber
    ],

    engineNumber: [
      a => a.engineNumber,
      a => a.insuredVehicle?.engineNumber
    ],

    chassisNumber: [
      a => a.chassisNumber,
      a => a.insuredVehicle?.chassisNumber
    ],

    vehicleValue: [
      a => a.vehicleValue,
      a => a.insuredVehicle?.vehicleValue
    ],

    // Driver information
    driverName: [
      a => a.driverName,
      a => a.driverDetails?.name,
      a => a.primaryVehicle?.driverName,
      a => a.driver?.name
    ],

    driverAge: [
      a => a.driverAge,
      a => a.driverDetails?.age,
      a => a.driver?.age
    ],

    driverSex: [
      a => a.driverSex,
      a => a.driverDetails?.sex,
      a => a.driver?.sex
    ],

    driverPhone: [
      a => a.driverPhone,
      a => a.driverDetails?.phone,
      a => a.primaryVehicle?.driverPhone,
      a => a.driver?.phone
    ],

    driverLicenseNumber: [
      a => a.driverLicenseNumber,
      a => a.driverDetails?.licenseNumber,
      a => a.primaryVehicle?.driverLicense,
      a => a.driver?.licenseNumber
    ],

    driverLicenseType: [
      a => a.driverLicenseType,
      a => a.driverDetails?.licenseType,
      a => a.driver?.licenseType
    ],

    driverExperience: [
      a => a.driverExperience,
      a => a.driverDetails?.drivingExperience,
      a => a.driver?.experience
    ],

    driverRelationship: [
      a => a.driverRelationship,
      a => a.driverDetails?.relationship,
      a => a.driver?.relationship
    ],
    
    // Accident timing and location
    accidentDate: [
      a => a.accidentDate,
      a => a.incidentDate,
      a => a.accidentDetails?.dateOfAccident,
      a => a.date,
      a => a.reportDate
    ],

    accidentTime: [
      a => a.accidentTime,
      a => a.incidentTime,
      a => a.accidentDetails?.timeOfAccident,
      a => a.time,
      a => a.reportTime
    ],
    
    location: [
      a => a.locationText,
      a => a.location?.address,
      a => typeof a.location === 'string' ? a.location : null,
      a => a.accidentDetails?.placeOfAccident,
      a => a.location?.city
    ],

    description: [
      a => a.description,
      a => a.accidentDetails?.howDidAccidentHappen,
      a => a.incident?.description,
      a => a.details
    ],
    
    // Damage and incident details
    damageInfo: [
      a => a.damage,
      a => a.accidentDetails
    ],
    
    incidentInfo: [
      a => a.incident,
      a => a.accidentDetails
    ]
  };
  
  const mapping = customMappings[fieldName];
  if (mapping) {
    for (const pathFunc of mapping) {
      try {
        const result = pathFunc(accident);
        if (result !== undefined && result !== null && result !== '') {
          return result;
        }
      } catch (e) {
        continue;
      }
    }
  }
  
  return null;
};

/**
 * Process and categorize evidence files with proper URL construction
 */
export const processEvidenceFiles = (accident, baseUrl = null) => {
  const allFiles = [];
  const evidence = accident?.evidence || {};
  
  console.log('🔍 Processing accident evidence:', {
    accidentId: accident?._id,
    hasEvidence: !!accident?.evidence,
    evidenceKeys: accident?.evidence ? Object.keys(accident.evidence) : [],
    photosCount: accident?.evidence?.photos?.length || 0,
    videosCount: accident?.evidence?.videos?.length || 0,
    legacyPhotosCount: accident?.photos?.length || 0
  });
  
  // Process evidence photos
  if (evidence.photos && Array.isArray(evidence.photos)) {
    console.log(`📸 Processing ${evidence.photos.length} evidence photos`);
    evidence.photos.forEach((photo, i) => {
      const urls = createFileUrls(photo, baseUrl);
      if (urls.length > 0) {
        allFiles.push({
          ...photo,
          urls,
          group: 'Photo',
          type: 'image',
          displayName: photo.displayName || photo.originalName || photo.filename || `Photo ${i + 1}`
        });
      }
    });
  }
  
  // Process evidence videos
  if (evidence.videos && Array.isArray(evidence.videos)) {
    console.log(`🎥 Processing ${evidence.videos.length} evidence videos`);
    evidence.videos.forEach((video, i) => {
      const urls = createFileUrls(video, baseUrl);
      if (urls.length > 0) {
        allFiles.push({
          ...video,
          urls,
          group: 'Video',
          type: 'video',
          displayName: video.displayName || video.originalName || video.filename || `Video ${i + 1}`
        });
      }
    });
  }
  
  // Process evidence documents
  if (evidence.documents && Array.isArray(evidence.documents)) {
    console.log(`📄 Processing ${evidence.documents.length} evidence documents`);
    evidence.documents.forEach((doc, i) => {
      const urls = createFileUrls(doc, baseUrl);
      if (urls.length > 0) {
        allFiles.push({
          ...doc,
          urls,
          group: 'Document',
          type: 'document',
          displayName: doc.displayName || doc.originalName || doc.filename || `Document ${i + 1}`
        });
      }
    });
  }
  
  // Process evidence audio recordings
  if (evidence.audioRecordings && Array.isArray(evidence.audioRecordings)) {
    console.log(`🎵 Processing ${evidence.audioRecordings.length} evidence audio files`);
    evidence.audioRecordings.forEach((audio, i) => {
      const urls = createFileUrls(audio, baseUrl);
      if (urls.length > 0) {
        allFiles.push({
          ...audio,
          urls,
          group: 'Audio',
          type: 'audio',
          displayName: audio.displayName || audio.originalName || audio.filename || `Audio ${i + 1}`
        });
      }
    });
  }
  
  // Process legacy photos array (fallback)
  const rawPhotos = accident?.photos || [];
  if (Array.isArray(rawPhotos) && allFiles.length === 0) {
    console.log(`📸 Processing ${rawPhotos.length} legacy photos as fallback`);
    rawPhotos.forEach((p, i) => {
      if (typeof p === 'string') {
        const urls = createFileUrls({ filename: p }, baseUrl);
        allFiles.push({ 
          urls,
          group: 'Photo', 
          type: 'image', 
          filename: `photo-${i}`, 
          displayName: `Photo ${i + 1}` 
        });
      } else if (p && typeof p === 'object') {
        const urls = createFileUrls(p, baseUrl);
        if (urls.length > 0) {
          allFiles.push({ 
            ...p, 
            urls,
            group: p.group || 'Photo', 
            type: 'image', 
            displayName: p.originalName || p.filename || `Photo ${i + 1}` 
          });
        }
      }
    });
  }
  
  console.log(`✅ Total processed files: ${allFiles.length}`, {
    photos: allFiles.filter(f => f.type === 'image').length,
    videos: allFiles.filter(f => f.type === 'video').length,
    documents: allFiles.filter(f => f.type === 'document').length,
    audio: allFiles.filter(f => f.type === 'audio').length
  });
  
  return allFiles;
};

/**
 * Render status badge with appropriate styling
 */
export const renderStatusBadge = (status, type = 'status') => {
  const colorMap = {
    status: {
      'pending': 'bg-yellow-100 text-yellow-800',
      'draft': 'bg-gray-100 text-gray-800',
      'submitted': 'bg-blue-100 text-blue-800',
      'reported': 'bg-yellow-100 text-yellow-800',
      'under_review': 'bg-blue-100 text-blue-800',
      'investigation': 'bg-blue-100 text-blue-800',
      'approved': 'bg-green-100 text-green-800',
      'settled': 'bg-green-100 text-green-800',
      'closed': 'bg-gray-100 text-gray-800',
      'rejected': 'bg-red-100 text-red-800'
    },
    severity: {
      'minor': 'bg-green-100 text-green-800',
      'moderate': 'bg-orange-100 text-orange-800',
      'major': 'bg-red-100 text-red-800',
      'total_loss': 'bg-red-100 text-red-800'
    }
  };
  
  const colors = colorMap[type] || colorMap.status;
  const colorClass = colors[status?.toLowerCase()] || 'bg-gray-100 text-gray-800';
  
  return (
    <span className={`px-2 py-1 rounded text-xs font-medium ${colorClass}`}>
      {status || 'Pending'}
    </span>
  );
};

/**
 * Render field with proper formatting and fallback handling
 */
export const renderField = (label, value, className = "") => {
  let displayValue = value;
  
  if (value === null || value === undefined || value === '' || value === 'N/A') {
    displayValue = '—';
  } else if (typeof value === 'boolean') {
    displayValue = value ? 'Yes' : 'No';
  } else if (typeof value === 'number') {
    displayValue = value.toString();
  } else if (value instanceof Date) {
    displayValue = value.toLocaleDateString();
  } else if (typeof value === 'string' && value.includes('T') && !isNaN(Date.parse(value))) {
    // Handle ISO date strings
    displayValue = new Date(value).toLocaleDateString();
  }
  
  return (
    <div className={className}>
      <label className="block text-sm font-medium text-gray-700 mb-1">{label}</label>
      <div className="px-3 py-2 bg-gray-50 border border-gray-200 rounded text-gray-900">
        {displayValue}
      </div>
    </div>
  );
};

/**
 * Normalize accident data for consistent display
 */
export const normalizeAccidentData = (accident) => {
  if (!accident) return null;
  
  return {
    ...accident,
    
    // Normalized customer information
    customerName: getAccidentFieldValue(accident, 'customerName'),
    customerPhone: getAccidentFieldValue(accident, 'customerPhone'),
    customerEmail: getAccidentFieldValue(accident, 'customerEmail'),
    
    // Normalized vehicle information
    vehicleMake: getAccidentFieldValue(accident, 'vehicleMake'),
    vehicleModel: getAccidentFieldValue(accident, 'vehicleModel'),
    vehicleYear: getAccidentFieldValue(accident, 'vehicleYear'),
    plateNumber: getAccidentFieldValue(accident, 'plateNumber'),
    policyNumber: getAccidentFieldValue(accident, 'policyNumber'),
    
    // Normalized accident information
    accidentDate: getAccidentFieldValue(accident, 'accidentDate'),
    accidentTime: getAccidentFieldValue(accident, 'accidentTime'),
    location: getAccidentFieldValue(accident, 'location'),
    description: getAccidentFieldValue(accident, 'description'),
    
    // Normalized driver information
    driverName: getAccidentFieldValue(accident, 'driverName'),
    driverAge: getAccidentFieldValue(accident, 'driverAge'),
    driverPhone: getAccidentFieldValue(accident, 'driverPhone'),
    driverLicenseNumber: getAccidentFieldValue(accident, 'driverLicenseNumber'),
    
    // Process evidence files
    evidenceFiles: processEvidenceFiles(accident),
    
    // Status and metadata
    status: accident.status || 'pending',
    severity: accident.damage?.severity || accident.severity || 'unknown',
    reportNumber: accident.reportNumber || accident._id,
    reportDate: accident.reportDate || accident.createdAt
  };
};

/**
 * Get file icon based on file type
 */
export const getFileIcon = (type) => {
  const icons = {
    image: '📷',
    video: '🎥',
    document: '📄',
    audio: '🎵'
  };
  
  return icons[type] || '📄';
};

/**
 * Validate file for upload
 */
export const validateFile = (file, type = 'any') => {
  const errors = [];
  
  if (!file) {
    errors.push('No file provided');
    return errors;
  }
  
  // Size limits
  const sizeLimits = {
    image: 5 * 1024 * 1024, // 5MB
    video: 50 * 1024 * 1024, // 50MB
    document: 10 * 1024 * 1024, // 10MB
    audio: 10 * 1024 * 1024 // 10MB
  };
  
  // MIME type validation
  const allowedTypes = {
    image: ['image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp'],
    video: ['video/mp4', 'video/avi', 'video/mov', 'video/wmv', 'video/webm'],
    document: ['application/pdf', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'],
    audio: ['audio/mp3', 'audio/wav', 'audio/ogg', 'audio/m4a']
  };
  
  if (type !== 'any') {
    const limit = sizeLimits[type];
    const types = allowedTypes[type];
    
    if (limit && file.size > limit) {
      errors.push(`File size exceeds ${formatFileSize(limit)} limit`);
    }
    
    if (types && !types.includes(file.type)) {
      errors.push(`Invalid file type. Allowed: ${types.join(', ')}`);
    }
  }
  
  // General validations
  if (file.name && file.name.length > 100) {
    errors.push('File name too long (max 100 characters)');
  }
  
  return errors;
};

export default {
  getAccidentFieldValue,
  processEvidenceFiles,
  renderStatusBadge,
  renderField,
  normalizeAccidentData,
  getFileIcon,
  validateFile
};
