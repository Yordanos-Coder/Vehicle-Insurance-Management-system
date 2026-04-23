/**
 * SIMPLIFIED Accident Report Controller
 * This version bypasses complex transformations and accepts data directly
 */

import AccidentReport from '../models/AccidentReport.js';
import { processUploadedFiles, categorizeFiles } from '../utils/fileUrlHelper.js';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Multer configuration
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadPath = path.join(__dirname, '../uploads/accident-reports');
    if (!fs.existsSync(uploadPath)) {
      fs.mkdirSync(uploadPath, { recursive: true });
    }
    cb(null, uploadPath);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, file.fieldname + '-' + uniqueSuffix + path.extname(file.originalname));
  }
});

const fileFilter = (req, file, cb) => {
  const allowedTypes = [
    'image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp',
    'video/mp4', 'video/avi', 'video/mov', 'video/wmv',
    'application/pdf', 'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
  ];
  
  if (allowedTypes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error(`Invalid file type: ${file.mimetype}`), false);
  }
};

export const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 50 * 1024 * 1024 // 50MB
  }
});

/**
 * Create Accident Report - SIMPLIFIED VERSION
 */
export const createAccidentReport = async (req, res) => {
  let parsedData = null;
  
  try {
    console.log('🔍 ========== ACCIDENT REPORT SUBMISSION START ==========');
    console.log('📥 Request received at:', new Date().toISOString());
    console.log('👤 User ID:', req.user?.id);
    console.log('👤 User Role:', req.user?.role);
    console.log('📋 Request body keys:', Object.keys(req.body));
    console.log('📎 Files received:', req.files?.length || 0);
    
    // Check if reportData exists
    if (!req.body.reportData) {
      console.error('❌ No reportData in request body');
      return res.status(400).json({
        success: false,
        message: 'No report data provided',
        error: 'MISSING_REPORT_DATA'
      });
    }
    
    const { reportData } = req.body;
    console.log('📄 reportData type:', typeof reportData);
    
    // Parse reportData
    try {
      parsedData = typeof reportData === 'string' ? JSON.parse(reportData) : reportData;
      console.log('✅ Data parsed successfully');
      console.log('📋 Parsed data keys:', Object.keys(parsedData));
    } catch (parseError) {
      console.error('❌ JSON parse error:', parseError.message);
      return res.status(400).json({
        success: false,
        message: 'Invalid JSON data in reportData',
        error: 'JSON_PARSE_ERROR',
        details: parseError.message
      });
    }
    
    // Process uploaded files
    console.log('📁 Processing uploaded files...');
    let categorizedFiles = {
      photos: [],
      videos: [],
      documents: [],
      audioRecordings: []
    };
    
    try {
      if (req.files && req.files.length > 0) {
        const processedFiles = processUploadedFiles(req.files);
        categorizedFiles = categorizeFiles(processedFiles);
        console.log(`✅ Processed ${processedFiles.length} files`);
      }
    } catch (fileProcessError) {
      console.error('❌ File processing error:', fileProcessError.message);
      return res.status(500).json({
        success: false,
        message: 'Failed to process uploaded files',
        error: 'FILE_PROCESSING_ERROR',
        details: fileProcessError.message
      });
    }
    
    // Generate report number
    const reportNumber = `AR-${Date.now()}-${Math.floor(Math.random() * 1000).toString().padStart(3, '0')}`;
    console.log('📋 Generated report number:', reportNumber);
    
    // Create report data - map frontend fields to backend schema to avoid validation errors
    console.log('📝 Creating complete report data...');

    // Normalize plate number sources
    const plateFromPrimary = parsedData.primaryVehicle && parsedData.primaryVehicle.plateNumber;
    const plateFromTop = parsedData.plateNumber || parsedData.policyNumber || parsedData.insuredVehicle?.registrationNumber || parsedData.insuredVehicle?.registrationNumber;
    const aggregatedPlate = (plateFromPrimary || plateFromTop || '').toString().trim();

    // Build a normalized plate in the format AA-12345 if possible, otherwise generate a safe placeholder
    const normalizePlate = (raw) => {
      if (!raw) return '';
      const s = String(raw).toUpperCase().replace(/[^A-Z0-9]/g, '');
      const letters = (s.replace(/\d/g, '').slice(0, 2) || 'XX').padEnd(2, 'X');
      const digits = (s.replace(/\D/g, '').slice(-5) || '').padStart(5, '0');
      return `${letters}-${digits}`;
    };
    const normalizedPlate = normalizePlate(aggregatedPlate);

    // Map incident <-> accidentDetails fields to satisfy required schema
    const accidentDetails = parsedData.accidentDetails || {};
    
    // Ensure all required accidentDetails fields have values
    accidentDetails.dateOfAccident = accidentDetails.dateOfAccident || parsedData.incidentDate || parsedData.incident?.date || new Date();
    accidentDetails.timeOfAccident = accidentDetails.timeOfAccident || parsedData.incidentTime || parsedData.incident?.time || '12:00';
    accidentDetails.placeOfAccident = accidentDetails.placeOfAccident || parsedData.location?.address || parsedData.location?.place || 'Location not specified';
    accidentDetails.howDidAccidentHappen = accidentDetails.howDidAccidentHappen || parsedData.incident?.description || parsedData.incidentDescription || parsedData.description || 'Description not provided';

    // Map human-readable incident.type (e.g., "Parking lot incident") to enum keys (e.g., "parking_lot_incident")
    const mapIncidentType = (label) => {
      if (!label) return undefined;
      const key = String(label).toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '');
      const allowed = [
        'rear_end_collision','head_on_collision','side_impact_collision','multi_vehicle_collision','single_vehicle_accident','rollover_accident','hit_and_run','parking_lot_incident','intersection_accident','highway_accident','weather_related_accident','animal_collision','pedestrian_accident','bicycle_accident','motorcycle_accident','commercial_vehicle_accident','construction_zone_accident','other'
      ];
      return allowed.includes(key) ? key : undefined;
    };

    let mappedIncidentType;
    if (parsedData.incident && parsedData.incident.type) {
      // Only process non-empty strings
      if (parsedData.incident.type.trim() !== '') {
        mappedIncidentType = mapIncidentType(parsedData.incident.type);
        if (mappedIncidentType) accidentDetails.type = mappedIncidentType;
        else accidentDetails.type = undefined;
      } else {
        accidentDetails.type = undefined;
      }
    } else {
      accidentDetails.type = undefined;
    }

    // Sanitize damage severity: convert empty strings to undefined and normalize known labels
    if (parsedData.damage && typeof parsedData.damage.severity === 'string') {
      const sev = parsedData.damage.severity.trim().toLowerCase();
      const allowedDamage = ['minor','moderate','major','total_loss'];
      parsedData.damage.severity = allowedDamage.includes(sev) ? sev : undefined;
    }
    
    // Sanitize enum fields: convert empty strings to undefined to prevent validation errors
    const sanitizeEnum = (obj, path) => {
      const keys = path.split('.');
      let current = obj;
      for (let i = 0; i < keys.length - 1; i++) {
        if (!current[keys[i]]) return;
        current = current[keys[i]];
      }
      const lastKey = keys[keys.length - 1];
      if (current[lastKey] === '' || current[lastKey] === null) {
        delete current[lastKey];
      }
    };
    
    // Sanitize all enum fields
    if (parsedData.location) {
      sanitizeEnum(parsedData, 'location.roadType');
    }
    if (parsedData.incident) {
      sanitizeEnum(parsedData, 'incident.type');
      sanitizeEnum(parsedData, 'incident.actionTaken');
      sanitizeEnum(parsedData, 'incident.direction');
    }
    if (parsedData.weather) {
      sanitizeEnum(parsedData, 'weather.condition');
      sanitizeEnum(parsedData, 'weather.visibility');
      sanitizeEnum(parsedData, 'weather.roadSurface');
      sanitizeEnum(parsedData, 'weather.lighting');
    }
    if (parsedData.driverDetails) {
      sanitizeEnum(parsedData, 'driverDetails.sex');
      sanitizeEnum(parsedData, 'driverDetails.relationship');
    }
    if (parsedData.policyHolder) {
      sanitizeEnum(parsedData, 'policyHolder.sex');
      sanitizeEnum(parsedData, 'policyHolder.maritalStatus');
    }
    if (parsedData.insuredVehicle) {
      sanitizeEnum(parsedData, 'insuredVehicle.fuelType');
    }

    const completeReportData = {
      reportNumber,
      reportedBy: parsedData.reportedBy || parsedData.policyHolder?.name || 'Unknown Reporter',
      reportTime: new Date().toLocaleTimeString(),
      reportDate: new Date(),
      incidentDate: new Date(parsedData.incidentDate || accidentDetails.dateOfAccident || new Date()),
      incidentTime: parsedData.incidentTime || accidentDetails.timeOfAccident || '12:00',
      customerId: req.user.id,
      evidence: categorizedFiles,

      // Top-level vehicle fields for easy access
      vehicleMake: parsedData.vehicleMake || parsedData.insuredVehicle?.make || parsedData.primaryVehicle?.make || '',
      vehicleModel: parsedData.vehicleModel || parsedData.insuredVehicle?.model || parsedData.primaryVehicle?.model || '',
      vehicleYear: parsedData.vehicleYear || parsedData.insuredVehicle?.yearOfManufacture || parsedData.primaryVehicle?.year || '',
      vehicleColor: parsedData.vehicleColor || parsedData.insuredVehicle?.color || parsedData.primaryVehicle?.color || '',
      vehiclePlate: normalizedPlate || parsedData.plateNumber || parsedData.insuredVehicle?.registrationNumber || '',
      vehicleHorsePower: parsedData.vehicleHorsePower || parsedData.insuredVehicle?.horsePower || '',

      policyHolder: parsedData.policyHolder || {},
      location: {
        address: parsedData.location?.address || accidentDetails.placeOfAccident || 'Location not specified',
        city: parsedData.location?.city || '',
        region: parsedData.location?.region || '',
        nearestLandmark: parsedData.location?.nearestLandmark || '',
        roadType: parsedData.location?.roadType || undefined, // Don't send empty string
        intersection: parsedData.location?.intersection || false,
        trafficSignals: parsedData.location?.trafficSignals || false
      },
      incident: {
        ...(parsedData.incident || {}),
        type: mappedIncidentType || (parsedData.incident?.type && parsedData.incident.type.trim() !== '' ? parsedData.incident.type : undefined),
        description: parsedData.incident?.description || accidentDetails.howDidAccidentHappen || 'No description provided',
        actionTaken: parsedData.incident?.actionTaken || undefined, // Don't send empty string
        direction: parsedData.incident?.direction || undefined // Don't send empty string
      },
      insuredVehicle: parsedData.insuredVehicle || {},
      driverDetails: parsedData.driverDetails || {},
      weather: parsedData.weather || {},
      damage: parsedData.damage || {},
      accidentDetails,

      // Ensure primaryVehicle contains plateNumber and other vehicle data
      primaryVehicle: {
        ...(parsedData.primaryVehicle || {}),
        make: parsedData.vehicleMake || parsedData.insuredVehicle?.make || parsedData.primaryVehicle?.make || '',
        model: parsedData.vehicleModel || parsedData.insuredVehicle?.model || parsedData.primaryVehicle?.model || '',
        year: parsedData.vehicleYear || parsedData.insuredVehicle?.yearOfManufacture || parsedData.primaryVehicle?.year || '',
        color: parsedData.vehicleColor || parsedData.insuredVehicle?.color || parsedData.primaryVehicle?.color || '',
        plateNumber: normalizedPlate || (parsedData.primaryVehicle && parsedData.primaryVehicle.plateNumber) || normalizePlate(String(Date.now()))
      },

      policeInvolved: parsedData.policeInvolved || false,
      policeReportNumber: parsedData.policeReportNumber || null,
      policeStationName: parsedData.policeStationName || null,
      injuriesReported: parsedData.injuriesReported || false,
      injuryDescription: parsedData.injuryDescription || null,
      thirdPartyInvolved: parsedData.thirdPartyInvolved || false,
      thirdPartyVehicle: parsedData.thirdPartyVehicle || {},
      additionalInfo: parsedData.additionalInfo || null,

      status: 'submitted',

      workflow: {
        submittedAt: new Date(),
        priority: 'normal'
      },

      assessment: {},
      financial: {},
      communications: [],
      signatures: {}
    };

    // Log key fields that often cause DB validation errors
    console.log('ℹ️ primaryVehicle.plateNumber ->', completeReportData.primaryVehicle.plateNumber);
    console.log('ℹ️ accidentDetails (required keys):', {
      dateOfAccident: accidentDetails.dateOfAccident,
      timeOfAccident: accidentDetails.timeOfAccident,
      placeOfAccident: accidentDetails.placeOfAccident,
      howDidAccidentHappen: accidentDetails.howDidAccidentHappen
    });

    console.log('💾 Creating accident report document...');
    
    // Validate plate number format (7 characters: 2 letters + 5 digits)
    const plateNumber = completeReportData.primaryVehicle.plateNumber;
    if (plateNumber) {
      const plateRegex = /^[A-Z]{2}\d{5}$/;
      const cleanPlate = plateNumber.replace(/[^A-Z0-9]/g, ''); // Remove hyphens/spaces
      
      if (!plateRegex.test(cleanPlate)) {
        console.error('❌ Invalid plate number format:', plateNumber);
        return res.status(400).json({
          success: false,
          message: 'Invalid plate number format. Must be 2 capital letters followed by 5 digits (e.g., AA12345)',
          error: 'INVALID_PLATE_NUMBER',
          plateNumber: plateNumber
        });
      }
      
      // Check for duplicate plate number in existing accident reports
      const existingReport = await AccidentReport.findOne({
        'primaryVehicle.plateNumber': { $regex: new RegExp('^' + cleanPlate.replace(/[-\s]/g, ''), 'i') }
      }).select('reportNumber status createdAt');
      
      if (existingReport) {
        console.error('❌ Duplicate plate number found:', cleanPlate);
        return res.status(400).json({
          success: false,
          message: `This plate number (${cleanPlate}) has already been reported in an accident`,
          error: 'DUPLICATE_PLATE_NUMBER',
          plateNumber: cleanPlate,
          existingReport: {
            reportNumber: existingReport.reportNumber,
            status: existingReport.status,
            reportedAt: existingReport.createdAt
          }
        });
      }
    }
    
    const accidentReport = new AccidentReport(completeReportData);
    
    console.log('💾 Saving accident report to database...');
    try {
      await accidentReport.save();
      console.log('✅ Accident report saved successfully:', accidentReport.reportNumber);
    } catch (saveError) {
      console.error('❌ Database save error:', saveError.message);
      console.error('❌ Save error name:', saveError.name);
      
      if (saveError.name === 'ValidationError') {
        const validationErrors = Object.keys(saveError.errors).map(field => ({
          field,
          message: saveError.errors[field].message,
          value: saveError.errors[field].value
        }));
        
        console.error('❌ Validation errors:', JSON.stringify(validationErrors, null, 2));
        
        return res.status(400).json({
          success: false,
          message: 'Database validation failed',
          error: 'DB_VALIDATION_ERROR',
          details: validationErrors.map(e => `${e.field}: ${e.message}`),
          validationErrors: validationErrors
        });
      }
      
      throw saveError;
    }
    
    console.log('✅ ========== ACCIDENT REPORT SUBMISSION SUCCESS ==========');
    console.log('✅ Report ID:', accidentReport._id);
    console.log('✅ Report Number:', accidentReport.reportNumber);
    
    res.status(201).json({
      success: true,
      message: 'Accident report created successfully',
      reportId: accidentReport._id,
      reportNumber: accidentReport.reportNumber
    });
    
  } catch (error) {
    console.error('❌ ========== ACCIDENT REPORT SUBMISSION ERROR ==========');
    console.error('❌ Error occurred at:', new Date().toISOString());
    console.error('❌ Error name:', error.name);
    console.error('❌ Error message:', error.message);
    console.error('❌ Error stack:', error.stack);
    
    // Always send a response
    if (!res.headersSent) {
      res.status(500).json({
        success: false,
        message: 'Failed to create accident report',
        error: error.message,
        errorType: error.name
      });
    }
  }
};

// Export other functions from original controller if needed
export { upload as default };


/**
 * Get Customer's Accident Reports
 */
export const getCustomerReports = async (req, res) => {
  try {
    console.log('🔍 Fetching customer reports for user:', req.user.id);
    
    const { status, page = 1, limit = 10, search } = req.query;
    const query = { customerId: req.user.id };
    
    if (status && status !== 'all') {
      query.status = status;
    }
    
    // Add search functionality
    if (search) {
      query.$or = [
        { reportNumber: { $regex: search, $options: 'i' } },
        { 'location.address': { $regex: search, $options: 'i' } },
        { 'location.city': { $regex: search, $options: 'i' } },
        { 'insuredVehicle.make': { $regex: search, $options: 'i' } },
        { 'insuredVehicle.model': { $regex: search, $options: 'i' } },
        { 'insuredVehicle.registrationNumber': { $regex: search, $options: 'i' } }
      ];
    }
    
    const skip = (page - 1) * limit;
    
    const reports = await AccidentReport.find(query)
      .populate('customerId', 'fullName email phone')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit))
      .select('-__v');
    
    const total = await AccidentReport.countDocuments(query);
    
    // Calculate statistics
    const allReports = await AccidentReport.find({ customerId: req.user.id });
    const stats = {
      total: allReports.length,
      byStatus: {},
      recentActivity: 0
    };
    
    // Count by status
    allReports.forEach(report => {
      const status = report.status || 'unknown';
      stats.byStatus[status] = (stats.byStatus[status] || 0) + 1;
      
      // Count recent activity (last 7 days)
      const lastUpdate = report.updatedAt || report.createdAt;
      const daysSinceUpdate = (new Date() - new Date(lastUpdate)) / (1000 * 60 * 60 * 24);
      if (daysSinceUpdate <= 7) {
        stats.recentActivity++;
      }
    });
    
    console.log(`✅ Found ${reports.length} reports for user ${req.user.id}`);
    console.log(`📊 Statistics:`, stats);
    
    // Transform reports to include computed fields for frontend compatibility
    const transformedReports = reports.map(report => {
      const reportObj = report.toObject();
      
      // Add computed fields
      return {
        ...reportObj,
        // Ensure these fields exist for frontend display
        claimNumber: reportObj.reportNumber || reportObj.claimNumber,
        date: reportObj.incidentDate || reportObj.date,
        locationText: reportObj.location?.address || reportObj.locationText || 'Unknown Location',
        vehicleMake: reportObj.insuredVehicle?.make || reportObj.vehicleMake || 'N/A',
        vehicleModel: reportObj.insuredVehicle?.model || reportObj.vehicleModel || 'N/A',
        description: reportObj.incident?.description || reportObj.description || reportObj.accidentDetails?.howDidAccidentHappen || '',
        evidenceCount: (
          (reportObj.evidence?.photos?.length || 0) +
          (reportObj.evidence?.videos?.length || 0) +
          (reportObj.evidence?.documents?.length || 0) +
          (reportObj.evidence?.audioRecordings?.length || 0)
        )
      };
    });
    
    res.status(200).json({
      success: true,
      data: {
        accidents: transformedReports,
        totalPages: Math.ceil(total / limit),
        stats: stats
      }
    });
    
  } catch (error) {
    console.error('❌ Error fetching customer reports:', error.message);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch accident reports',
      error: error.message
    });
  }
};

/**
 * Get Single Accident Report
 */
export const getAccidentReport = async (req, res) => {
  try {
    const { reportId } = req.params;
    console.log('🔍 Fetching report:', reportId);
    
    const report = await AccidentReport.findById(reportId)
      .populate('customerId', 'fullName email phone');
    
    if (!report) {
      return res.status(404).json({
        success: false,
        message: 'Accident report not found'
      });
    }
    
    // Check if user has access to this report
    if (report.customerId.toString() !== req.user.id && 
        !['admin', 'staff', 'adjuster'].includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: 'Access denied'
      });
    }
    
    console.log('✅ Report found:', report.reportNumber);
    
    // Transform report to include computed fields for frontend compatibility
    const reportObj = report.toObject();
    const transformedReport = {
      ...reportObj,
      // Ensure these fields exist for frontend display
      claimNumber: reportObj.reportNumber || reportObj.claimNumber,
      date: reportObj.incidentDate || reportObj.date,
      locationText: reportObj.location?.address || reportObj.locationText || 'Unknown Location',
      vehicleMake: reportObj.insuredVehicle?.make || reportObj.vehicleMake || 'N/A',
      vehicleModel: reportObj.insuredVehicle?.model || reportObj.vehicleModel || 'N/A',
      description: reportObj.incident?.description || reportObj.description || reportObj.accidentDetails?.howDidAccidentHappen || '',
      evidenceCount: (
        (reportObj.evidence?.photos?.length || 0) +
        (reportObj.evidence?.videos?.length || 0) +
        (reportObj.evidence?.documents?.length || 0) +
        (reportObj.evidence?.audioRecordings?.length || 0)
      )
    };
    
    res.status(200).json({
      success: true,
      data: {
        accident: transformedReport
      }
    });
    
  } catch (error) {
    console.error('❌ Error fetching report:', error.message);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch accident report',
      error: error.message
    });
  }
};
