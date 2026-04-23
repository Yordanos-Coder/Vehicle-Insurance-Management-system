import express from 'express';
import {
  createAccidentReport,
  getCustomerReports,
  getAccidentReport,
  upload
} from '../controllers/accidentReportController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();
router.use(protect);

// Health check endpoint for testing
router.get('/accident-report/health', (req, res) => {
  res.json({
    success: true,
    message: 'Accident report routes are working',
    timestamp: new Date().toISOString(),
    user: req.user ? { id: req.user.id, role: req.user.role } : null
  });
});

// Main route - Create accident report
router.post(
  '/accident-report',
  (req, res, next) => {
    // Wrap multer upload in error handler to prevent connection reset
    upload.array('files', 20)(req, res, (err) => {
      if (err) {
        console.error('❌ Multer upload error:', err.message);
        console.error('❌ Multer error code:', err.code);
        console.error('❌ Multer error stack:', err.stack);
        
        // Handle specific multer errors
        if (err.code === 'LIMIT_FILE_SIZE') {
          return res.status(413).json({
            success: false,
            message: 'File too large. Maximum file size is 50MB.',
            error: 'FILE_TOO_LARGE'
          });
        }
        
        if (err.code === 'LIMIT_FILE_COUNT') {
          return res.status(400).json({
            success: false,
            message: 'Too many files. Maximum 20 files allowed.',
            error: 'TOO_MANY_FILES'
          });
        }
        
        if (err.code === 'LIMIT_UNEXPECTED_FILE') {
          return res.status(400).json({
            success: false,
            message: 'Unexpected file field.',
            error: 'UNEXPECTED_FILE'
          });
        }
        
        // Generic multer error
        return res.status(400).json({
          success: false,
          message: err.message || 'File upload error',
          error: 'UPLOAD_ERROR'
        });
      }
      
      // No error, continue to controller
      next();
    });
  },
  createAccidentReport
);

// Get customer's reports
router.get('/accident-reports/my-reports', getCustomerReports);

// Get single report
router.get('/accident-report/:reportId', getAccidentReport);

// TEMPORARILY DISABLED ROUTES - Will be re-enabled after testing basic functionality
// These routes need their controller functions to be implemented

// router.put(
//   '/accident-report/:reportId',
//   upload.array('files', 20),
//   validateAccidentReport,
//   updateAccidentReport
// );

// router.post('/accident-report/pdf', generatePDFReport);
// router.get(
//   '/accident-reports/all',
//   authorize('staff', 'admin', 'adjuster'),
//   getAllReports
// );

// router.put(
//   '/accident-report/:reportId/status',
//   authorize('staff', 'admin', 'adjuster'),
//   updateReportStatus
// );

// router.post(
//   '/accident-report/:reportId/assessment',
//   authorize('staff', 'admin', 'adjuster'),
//   addAssessment
// );

// router.get(
//   '/accident-reports/statistics',
//   authorize('staff', 'admin'),
//   getReportStatistics
// );

export default router;