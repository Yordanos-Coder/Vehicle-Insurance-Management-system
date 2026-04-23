import { v2 as cloudinary } from 'cloudinary';
import fs from 'fs';
cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET
});

export const uploadToCloudinary = async (file, folder = 'claims') => {
  try {

    if (!file || !file.path || !fs.existsSync(file.path)) {
      throw new Error(`Local upload file not found: ${file?.path || file}`);
    }

    const result = await cloudinary.uploader.upload(file.path, {
      folder: folder,
      resource_type: 'auto',
      quality: 'auto',
      fetch_format: 'auto'
    });
    try {
      if (fs.existsSync(file.path)) fs.unlinkSync(file.path);
    } catch (unlinkErr) {
      console.warn('Failed to delete local file after cloud upload:', file.path, unlinkErr.message || unlinkErr);
    }
    
    return result;
  } catch (error) {

    try {
      if (file && file.path && fs.existsSync(file.path)) fs.unlinkSync(file.path);
    } catch (cleanupErr) {
      console.warn('Cleanup after failed cloud upload failed:', cleanupErr.message || cleanupErr);
    }
    throw error;
  }
};

export const deleteFromCloudinary = async (publicId) => {
  try {
    await cloudinary.uploader.destroy(publicId);
  } catch (error) {
    console.error('Cloudinary deletion failed:', error);
    throw error;
  }
};

export default cloudinary;