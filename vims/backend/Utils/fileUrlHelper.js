/**
 * File URL Helper Utilities
 * Standardizes file URL construction and validation
 */

import path from 'path';
import fs from 'fs';

/**
 * Construct proper file URL with multiple fallback strategies
 */
export const constructFileUrl = (file, baseUrl = null) => {
  if (!file) return null;
  
  const apiBase = baseUrl || process.env.FRONTEND_URL || process.env.API_BASE_URL || 'http://localhost:5000';
  
  // If file already has a complete URL
  if (file.url && file.url.startsWith('http')) {
    return file.url;
  }
  
  // If file has secure_url (Cloudinary)
  if (file.secure_url && file.secure_url.startsWith('http')) {
    return file.secure_url;
  }
  
  // Construct URL from path
  if (file.path) {
    let cleanPath = file.path;
    
    // Remove current working directory from path
    const cwd = process.cwd().replace(/\\/g, '/');
    if (cleanPath.includes(cwd)) {
      cleanPath = cleanPath.replace(cwd, '');
    }
    
    // Remove leading './' or '.\'
    if (cleanPath.startsWith('./') || cleanPath.startsWith('.\\')) {
      cleanPath = cleanPath.substring(2);
    }
    
    // Ensure path starts with '/'
    if (!cleanPath.startsWith('/')) {
      cleanPath = '/' + cleanPath;
    }
    
    // Normalize path separators
    cleanPath = cleanPath.replace(/\\/g, '/');
    
    return `${apiBase}${cleanPath}`;
  }
  
  // Construct URL from filename
  if (file.filename) {
    return `${apiBase}/uploads/accident-reports/${file.filename}`;
  }
  
  // If file is a string, treat as filename
  if (typeof file === 'string' && !file.startsWith('http')) {
    return `${apiBase}/uploads/accident-reports/${file}`;
  }
  
  return null;
};

/**
 * Create multiple fallback URLs for a file
 */
export const createFileUrls = (file, baseUrl = null) => {
  const urls = [];
  const apiBase = baseUrl || process.env.FRONTEND_URL || process.env.API_BASE_URL || 'http://localhost:5000';
  
  if (!file) return urls;
  
  // Primary URL from file object
  if (file.url && file.url.startsWith('http')) {
    urls.push(file.url);
  }
  
  if (file.secure_url && file.secure_url.startsWith('http')) {
    urls.push(file.secure_url);
  }
  
  // Fallback URLs based on filename
  if (file.filename) {
    urls.push(`${apiBase}/uploads/accident-reports/${file.filename}`);
    urls.push(`${apiBase}/uploads/accidents/${file.filename}`);
    urls.push(`${apiBase}/uploads/claims/${file.filename}`);
    urls.push(`${apiBase}/uploads/${file.filename}`);
  }
  
  // Fallback URLs based on path
  if (file.path) {
    let cleanPath = file.path;
    
    // Remove current working directory from path
    const cwd = process.cwd().replace(/\\/g, '/');
    if (cleanPath.includes(cwd)) {
      cleanPath = cleanPath.replace(cwd, '');
    }
    
    // Remove leading './' or '.\'
    if (cleanPath.startsWith('./') || cleanPath.startsWith('.\\')) {
      cleanPath = cleanPath.substring(2);
    }
    
    // Normalize path separators
    cleanPath = cleanPath.replace(/\\/g, '/');
    
    if (cleanPath.startsWith('/')) {
      urls.push(`${apiBase}${cleanPath}`);
    } else {
      urls.push(`${apiBase}/${cleanPath}`);
    }
  }
  
  // If it's a string, treat as filename
  if (typeof file === 'string' && !file.startsWith('http')) {
    urls.push(`${apiBase}/uploads/accident-reports/${file}`);
    urls.push(`${apiBase}/uploads/accidents/${file}`);
    urls.push(`${apiBase}/uploads/claims/${file}`);
  }
  
  // Remove duplicates and filter out empty URLs
  return [...new Set(urls)].filter(Boolean);
};

/**
 * Process uploaded files and create proper file objects with URLs
 */
export const processUploadedFiles = (files, baseUrl = null) => {
  if (!files || !Array.isArray(files)) return [];
  
  const apiBase = baseUrl || process.env.FRONTEND_URL || process.env.API_BASE_URL || 'http://localhost:5000';
  
  return files.map((file, index) => {
    // Construct proper file URLs
    const relativePath = file.path ? file.path.replace(/\\/g, '/').replace(process.cwd().replace(/\\/g, '/'), '') : null;
    const cleanPath = relativePath && relativePath.startsWith('/') ? relativePath : `/${relativePath}`;
    
    const fileInfo = {
      filename: file.filename,
      originalName: file.originalname,
      path: file.path,
      url: file.path ? `${apiBase}${cleanPath}` : `${apiBase}/uploads/accident-reports/${file.filename}`,
      size: file.size,
      mimeType: file.mimetype,
      uploadDate: new Date(),
      displayName: file.originalname || file.filename || `File ${index + 1}`,
      fieldname: file.fieldname
    };
    
    // Create fallback URLs
    fileInfo.urls = createFileUrls(fileInfo, baseUrl);
    
    return fileInfo;
  });
};

/**
 * Categorize files by type
 */
export const categorizeFiles = (files) => {
  const categories = {
    photos: [],
    videos: [],
    audioRecordings: [],
    documents: []
  };
  
  if (!files || !Array.isArray(files)) return categories;
  
  files.forEach(file => {
    const mimeType = file.mimeType || file.mimetype || '';
    
    if (mimeType.startsWith('image/')) {
      categories.photos.push(file);
    } else if (mimeType.startsWith('video/')) {
      categories.videos.push(file);
    } else if (mimeType.startsWith('audio/')) {
      categories.audioRecordings.push(file);
    } else {
      categories.documents.push(file);
    }
  });
  
  return categories;
};

/**
 * Validate file existence
 */
export const validateFileExists = async (filePath) => {
  try {
    if (!filePath) return false;
    
    // Handle relative paths
    let fullPath = filePath;
    if (!path.isAbsolute(filePath)) {
      fullPath = path.join(process.cwd(), filePath);
    }
    
    return fs.existsSync(fullPath);
  } catch (error) {
    console.error('Error validating file existence:', error);
    return false;
  }
};

/**
 * Get file type from MIME type
 */
export const getFileType = (mimeType) => {
  if (!mimeType) return 'unknown';
  
  if (mimeType.startsWith('image/')) return 'image';
  if (mimeType.startsWith('video/')) return 'video';
  if (mimeType.startsWith('audio/')) return 'audio';
  if (mimeType.includes('pdf') || mimeType.includes('document') || mimeType.includes('text')) return 'document';
  
  return 'document'; // Default to document for unknown types
};

/**
 * Format file size for display
 */
export const formatFileSize = (bytes) => {
  if (!bytes || bytes === 0) return '0 Bytes';
  
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
};

/**
 * Clean up file paths for consistent URL generation
 */
export const cleanFilePath = (filePath) => {
  if (!filePath) return null;
  
  let cleaned = filePath.toString();
  
  // Normalize path separators
  cleaned = cleaned.replace(/\\/g, '/');
  
  // Remove current working directory if present
  const cwd = process.cwd().replace(/\\/g, '/');
  if (cleaned.includes(cwd)) {
    cleaned = cleaned.replace(cwd, '');
  }
  
  // Remove leading './' or '.\'
  if (cleaned.startsWith('./')) {
    cleaned = cleaned.substring(2);
  }
  
  // Ensure path starts with '/' for absolute URLs
  if (!cleaned.startsWith('/')) {
    cleaned = '/' + cleaned;
  }
  
  return cleaned;
};

/**
 * Generate secure file URL with expiration (for future use)
 */
export const generateSecureFileUrl = (file, expirationMinutes = 60) => {
  // This is a placeholder for future implementation of secure URLs
  // Could be used with signed URLs or temporary access tokens
  const baseUrl = constructFileUrl(file);
  const timestamp = Date.now() + (expirationMinutes * 60 * 1000);
  
  return {
    url: baseUrl,
    expires: new Date(timestamp),
    secure: false // Set to true when implementing actual security
  };
};

export default {
  constructFileUrl,
  createFileUrls,
  processUploadedFiles,
  categorizeFiles,
  validateFileExists,
  getFileType,
  formatFileSize,
  cleanFilePath,
  generateSecureFileUrl
};