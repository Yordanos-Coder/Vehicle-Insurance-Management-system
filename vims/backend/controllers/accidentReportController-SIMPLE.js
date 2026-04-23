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
    
    // Create report data - use parsedData directly
    console.log('📝 Creating complete report data...');
    const completeReportData = {
      reportNumber,
      reportedBy: parsedData.reportedBy || parsedData.policyHolder?.name || 'Unknown Reporter',
      reportTime: new Date().toLocaleTimeString(),
      reportDate: new Date(),
      incidentDate: new Date(parsedData.incidentDate || new Date()),
      incidentTime: parsedData.incidentTime || '12:00',
      customerId: req.user.id,
      evidence: categorizedFiles,
      
      // Use parsed data directly
      policyHolder: parsedData.policyHolder || {},
      location: parsedData.location || {},
      incident: parsedData.incident || {},
      insuredVehicle: parsedData.insuredVehicle || {},
      driverDetails: parsedData.driverDetails || {},
      weather: parsedData.weather || {},
      damage: parsedData.damage || {},
      accidentDetails: parsedData.accidentDetails || {},
      
      // Additional fields
      policeInvolved: parsedData.policeInvolved || false,
      policeReportNumber: parsedData.policeReportNumber || null,
      policeStationName: parsedData.policeStationName || null,
      injuriesReported: parsedData.injuriesReported || false,
      injuryDescription: parsedData.injuryDescription || null,
      thirdPartyInvolved: parsedData.thirdPartyInvolved || false,
      thirdPartyVehicle: parsedData.thirdPartyVehicle || {},
      additionalInfo: parsedData.additionalInfo || null,
      
      // Status
      status: 'submitted',
      
      // Workflow
      workflow: {
        submittedAt: new Date(),
        priority: 'normal'
      },
      
      // Initialize other sections
      assessment: {},
      financial: {},
      communications: [],
      signatures: {}
    };

    console.log('💾 Creating accident report document...');
    const accidentReport = new AccidentReport(completeReportData);
    
    console.log('💾 Saving accident report to database...');
    try {
      await accidentReport.save();
      console.log('✅ Accident report saved successfully:', accidentReport.reportNumber);
    } catch (saveError) {
      console.error('❌ Database save error:', saveError.message);
      console.error('❌ Save error name:', saveError.name);
      
      if (saveError.name === 'ValidationError') {
        const validationErrors = Object.values(saveError.errors).map(err => err.message);
        return res.status(400).json({
          success: false,
          message: 'Database validation failed',
          error: 'DB_VALIDATION_ERROR',
          details: validationErrors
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
