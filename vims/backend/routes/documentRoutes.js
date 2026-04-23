import express from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { protect, authorize } from '../middleware/authMiddleware.js';
import Document from '../models/Document.js';

const router = express.Router();
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadPath = 'uploads/documents';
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

  const allowedTypes = /jpeg|jpg|png|gif|pdf|doc|docx|txt/;
  const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
  const mimetype = allowedTypes.test(file.mimetype);

  if (mimetype && extname) {
    return cb(null, true);
  } else {
    cb(new Error('Only images, PDFs, and documents are allowed'));
  }
};

const upload = multer({
  storage: storage,
  limits: {
    fileSize: 10 * 1024 * 1024
  },
  fileFilter: fileFilter
});
router.post('/upload', protect, upload.array('documents', 10), async (req, res) => {
  try {
    const { documentType, entityId, entityType } = req.body;
    const files = req.files;

    if (!files || files.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'No files uploaded'
      });
    }

    if (!documentType || !entityId || !entityType) {
      return res.status(400).json({
        success: false,
        message: 'Document type, entity ID, and entity type are required'
      });
    }

    const documents = [];

    for (const file of files) {
      const document = new Document({
        filename: file.filename,
        originalName: file.originalname,
        path: file.path,
        size: file.size,
        mimetype: file.mimetype,
        documentType,
        entityId,
        entityType,
        uploadedBy: req.user._id,
        url: `/uploads/documents/${file.filename}`
      });

      await document.save();
      documents.push(document);
    }

    res.status(201).json({
      success: true,
      message: 'Documents uploaded successfully',
      data: { documents }
    });
  } catch (error) {
    console.error('Document upload error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to upload documents',
      error: error.message
    });
  }
});
router.get('/entity/:entityType/:entityId', protect, async (req, res) => {
  try {
    const { entityType, entityId } = req.params;

    const documents = await Document.find({
      entityType,
      entityId
    }).populate('uploadedBy', 'fullName email').sort({ uploadedAt: -1 });

    res.json({
      success: true,
      data: { documents }
    });
  } catch (error) {
    console.error('Get documents error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve documents',
      error: error.message
    });
  }
});
router.get('/policies/:policyId/documents', protect, async (req, res) => {
  try {
    const { policyId } = req.params;

    const documents = await Document.find({
      entityType: 'policy',
      entityId: policyId
    }).populate('uploadedBy', 'fullName email').sort({ uploadedAt: -1 });

    res.json({
      success: true,
      data: { documents }
    });
  } catch (error) {
    console.error('Get policy documents error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve policy documents',
      error: error.message
    });
  }
});
router.get('/claims/:claimId/documents', protect, async (req, res) => {
  try {
    const { claimId } = req.params;

    const documents = await Document.find({
      entityType: 'claim',
      entityId: claimId
    }).populate('uploadedBy', 'fullName email').sort({ uploadedAt: -1 });

    res.json({
      success: true,
      data: { documents }
    });
  } catch (error) {
    console.error('Get claim documents error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve claim documents',
      error: error.message
    });
  }
});
router.get('/:documentId/download', protect, async (req, res) => {
  try {
    const { documentId } = req.params;

    const document = await Document.findById(documentId);

    if (!document) {
      return res.status(404).json({
        success: false,
        message: 'Document not found'
      });
    }
    if (req.user.role !== 'admin' && req.user.role !== 'staff') {
    }

    const filePath = path.resolve(document.path);

    if (!fs.existsSync(filePath)) {
      return res.status(404).json({
        success: false,
        message: 'File not found on server'
      });
    }

    res.download(filePath, document.originalName);
  } catch (error) {
    console.error('Document download error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to download document',
      error: error.message
    });
  }
});
router.delete('/:documentId', protect, async (req, res) => {
  try {
    const { documentId } = req.params;

    const document = await Document.findById(documentId);

    if (!document) {
      return res.status(404).json({
        success: false,
        message: 'Document not found'
      });
    }
    if (req.user.role !== 'admin' && req.user.role !== 'staff' && 
        document.uploadedBy.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to delete this document'
      });
    }
    if (fs.existsSync(document.path)) {
      fs.unlinkSync(document.path);
    }
    await Document.findByIdAndDelete(documentId);

    res.json({
      success: true,
      message: 'Document deleted successfully'
    });
  } catch (error) {
    console.error('Document delete error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to delete document',
      error: error.message
    });
  }
});
router.get('/my-documents', protect, async (req, res) => {
  try {
    const { documentType, entityType } = req.query;
    
    let query = { uploadedBy: req.user._id };
    
    if (documentType) {
      query.documentType = documentType;
    }
    
    if (entityType) {
      query.entityType = entityType;
    }

    const documents = await Document.find(query)
      .populate('uploadedBy', 'fullName email')
      .sort({ uploadedAt: -1 });

    res.json({
      success: true,
      data: { documents }
    });
  } catch (error) {
    console.error('Get user documents error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve documents',
      error: error.message
    });
  }
});
router.put('/:documentId', protect, async (req, res) => {
  try {
    const { documentId } = req.params;
    const { documentType, description } = req.body;

    const document = await Document.findById(documentId);

    if (!document) {
      return res.status(404).json({
        success: false,
        message: 'Document not found'
      });
    }
    if (req.user.role !== 'admin' && req.user.role !== 'staff' && 
        document.uploadedBy.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to update this document'
      });
    }

    if (documentType) document.documentType = documentType;
    if (description) document.description = description;

    await document.save();

    res.json({
      success: true,
      message: 'Document updated successfully',
      data: { document }
    });
  } catch (error) {
    console.error('Document update error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update document',
      error: error.message
    });
  }
});

export default router;