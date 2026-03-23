const cloudinary = require('cloudinary').v2;
const path = require('path');

const BACKEND_URL = process.env.BACKEND_URL || 'http://localhost:5000';

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

const uploadImage = async (filePath, folder = 'hotel-management') => {
  try {
    console.log('[uploadImage] Uploading:', filePath);
    const result = await cloudinary.uploader.upload(filePath, { folder, resource_type: 'auto' });
    console.log('[uploadImage] Success:', result.secure_url);
    return { url: result.secure_url, publicId: result.public_id, storage: 'cloudinary' };
  } catch (error) {
    console.error('[uploadImage] Cloudinary error:', error.message);
    // Use relative path for local fallback - keep file on disk
    const filename = path.basename(filePath);
    const localUrl = `/uploads/rooms/${filename}`;
    console.log('[uploadImage] Fallback to local:', localUrl);
    return { url: localUrl, publicId: filename, storage: 'local' };
  }
};

const deleteImage = async (publicId) => {
  try {
    await cloudinary.uploader.destroy(publicId);
    return true;
  } catch (error) {
    console.error('Image deletion failed:', error);
    return false;
  }
};

module.exports = { uploadImage, deleteImage };
