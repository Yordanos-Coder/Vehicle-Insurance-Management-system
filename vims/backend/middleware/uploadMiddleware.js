import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { dirname } from 'path';
import { Readable } from 'stream';
let cloudinary = null;
if (process.env.CLOUDINARY_CLOUD_NAME) {
  try {
    const mod = await import('cloudinary');
    cloudinary = mod.v2;

    try {
      cloudinary.config({
        cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
        api_key: process.env.CLOUDINARY_API_KEY,
        api_secret: process.env.CLOUDINARY_API_SECRET,
        secure: true
      });
    } catch (e) {

      console.warn('Cloudinary config warning:', e.message);
    }
  } catch (err) {
    console.warn('Cloudinary package not installed or failed to load:', err.message);
    cloudinary = null;
  }
}

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const PUBLIC_UPLOAD_PATH = process.env.PUBLIC_UPLOAD_PATH || '/uploads/';
const SERVER_BASE = process.env.SERVER_BASE_URL || `http://localhost:${process.env.PORT || 5000}`;

const UPLOAD_ROOT = path.join(process.cwd(), 'uploads');
const UPLOAD_CLAIMS = path.join(UPLOAD_ROOT, 'claims');
const UPLOAD_AVATARS = path.join(UPLOAD_ROOT, 'avatars');
const UPLOAD_CONTRACTS = path.join(UPLOAD_ROOT, 'contracts');
try {
  [UPLOAD_ROOT, UPLOAD_CLAIMS, UPLOAD_AVATARS, UPLOAD_CONTRACTS].forEach(dir => {
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  });
} catch (err) {
  console.warn('Failed to ensure upload directories exist:', err);
}

export function getFileUrl(filename, subfolder = 'claims') {
  if (!filename) return null;

  if (typeof filename === 'string' && (filename.startsWith('http://') || filename.startsWith('https://'))) return filename;
  if (process.env.CLOUDINARY_CLOUD_NAME) {
    try {
      return cloudinary.url(filename, { secure: true, resource_type: 'auto' });
    } catch (err) {

    }
  }

  const folder = subfolder === 'avatars' ? 'avatars' : subfolder === 'contracts' ? 'contracts' : 'claims';
  return `${SERVER_BASE}${PUBLIC_UPLOAD_PATH}${folder}/${encodeURIComponent(filename)}`;
}

export const deleteFiles = async (files, folder = 'claims') => {
  if (!files || files.length === 0) return;
  if (process.env.CLOUDINARY_CLOUD_NAME) {
    for (const file of files) {
      const publicId = typeof file === 'string' ? file : file.filename || file.public_id;
      if (!publicId) continue;
      try {
        await cloudinary.uploader.destroy(publicId, { resource_type: 'auto' });
      } catch (err) {
        console.warn('Cloudinary delete failed for', publicId, err.message);
      }
    }
    return;
  }
  for (const file of files) {
    const fileName = typeof file === 'string' ? file : file.filename || file;
    const filePath = path.join(process.cwd(), 'uploads', folder, fileName);
    try {
      if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
    } catch (err) {
      console.warn('Failed to delete file', filePath, err.message);
    }
  }
};
const storage = multer.memoryStorage();

const fileFilter = (req, file, cb) => {
  if (['photos', 'damagePhotos', 'scenePhotos', 'avatar', 'vehiclePhoto'].includes(file.fieldname)) {
    if (file.mimetype.startsWith('image/')) return cb(null, true);
    return cb(new multer.MulterError('LIMIT_UNEXPECTED_FILE', 'Only image files allowed'), false);
  }

  if (['trafficReports', 'trafficReport'].includes(file.fieldname)) {
    if (file.mimetype.startsWith('image/')) return cb(null, true);
    return cb(new multer.MulterError('LIMIT_UNEXPECTED_FILE', 'Only image files allowed'), false);
  }

  if (['documents', 'attachments', 'purchaseReceipt', 'ownershipCertificate', 'salesInvoice'].includes(file.fieldname)) {
    const allowed = [
      'application/pdf',
      'image/jpeg',
      'image/png',
      'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
    ];
    if (allowed.includes(file.mimetype)) return cb(null, true);
    return cb(new multer.MulterError('LIMIT_UNEXPECTED_FILE', 'Invalid document type'), false);
  }
  console.warn('Ignoring unexpected upload field:', file.fieldname);
  cb(null, false);
};

const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 5 * 1024 * 1024,
    files: 15
  }
});
const uploadBufferToCloudinary = (file) => {
  return new Promise((resolve, reject) => {
    const folder = file.fieldname === 'avatar' ? 'avatars' : 'claims';
    const resource_type = file.mimetype && file.mimetype.startsWith('image/') ? 'image' : 'raw';

    const stream = cloudinary.uploader.upload_stream({ folder, resource_type }, (error, result) => {
      if (error) return reject(error);
      return resolve(result);
    });

    const readable = new Readable();
    readable._read = () => {};
    readable.push(file.buffer);
    readable.push(null);
    readable.pipe(stream);
  });
};
const processAndUpload = async (req, res, next) => {
  try {
    if (!req.files) return next();
    const originalIsArray = Array.isArray(req.files);
    const filesArray = originalIsArray ? req.files : Object.values(req.files).flat();
    const uploaded = [];
    if (!process.env.CLOUDINARY_CLOUD_NAME) {
      for (const f of filesArray) {

        if (!f.buffer) {
          uploaded.push(f);
          continue;
        }
        const ext = path.extname(f.originalname || '') || (f.mimetype && f.mimetype.split('/')[1] ? `.${f.mimetype.split('/')[1]}` : '');
        const safeName = `${Date.now()}-${Math.round(Math.random()*1e9)}${ext}`.replace(/\s+/g, '_');
        
        let folder;
        let subfolder;
        if (f.fieldname === 'avatar') {
          folder = UPLOAD_AVATARS;
          subfolder = 'avatars';
        } else if (['purchaseReceipt', 'ownershipCertificate', 'salesInvoice', 'vehiclePhoto'].includes(f.fieldname)) {
          folder = UPLOAD_CONTRACTS;
          subfolder = 'contracts';
        } else {
          folder = UPLOAD_CLAIMS;
          subfolder = 'claims';
        }
        
        const dest = path.join(folder, safeName);

        try {
          fs.writeFileSync(dest, f.buffer);
          uploaded.push({
            fieldname: f.fieldname,
            originalname: f.originalname,
            encoding: f.encoding,
            mimetype: f.mimetype,
            size: f.size || fs.existsSync(dest) ? fs.statSync(dest).size : f.size,
            filename: safeName,
            path: getFileUrl(safeName, subfolder),
            url: getFileUrl(safeName, subfolder)
          });
        } catch (err) {
          console.warn('Failed to write upload to disk', dest, err.message);

          uploaded.push(f);
        }
      }
    } else {

      for (const f of filesArray) {

        if (!f.buffer) {
          uploaded.push(f);
          continue;
        }
        const result = await uploadBufferToCloudinary(f);

        uploaded.push({
          fieldname: f.fieldname,
          originalname: f.originalname,
          encoding: f.encoding,
          mimetype: f.mimetype,
          size: f.size || result.bytes,
          filename: result.public_id,
          path: result.secure_url,
          url: result.secure_url,
          public_id: result.public_id,
          raw_result: result
        });
      }
    }
    if (originalIsArray) {
      req.files = uploaded;
    } else {
      const byField = {};
      for (const u of uploaded) {
        if (!byField[u.fieldname]) byField[u.fieldname] = [];
        byField[u.fieldname].push(u);
      }
      req.files = byField;
    }

    return next();
  } catch (err) {
    return next(err);
  }
};
const wrapper = {
  any: () => (req, res, next) => upload.any()(req, res, (err) => { if (err) return next(err); processAndUpload(req, res, next); }),
  array: (field, maxCount) => (req, res, next) => upload.array(field, maxCount)(req, res, (err) => { if (err) return next(err); processAndUpload(req, res, next); }),
  fields: (fields) => (req, res, next) => upload.fields(fields)(req, res, (err) => { if (err) return next(err); processAndUpload(req, res, next); }),
  single: (field) => (req, res, next) => upload.single(field)(req, res, (err) => { if (err) return next(err); processAndUpload(req, res, next); })
};

export default wrapper;
