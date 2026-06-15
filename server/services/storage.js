const cloudinary = require('cloudinary').v2;

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key:    process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

/**
 * Upload a file buffer to Cloudinary
 * @param {Buffer} buffer - File buffer from multer
 * @param {string} folder - Cloudinary folder name
 * @returns {Promise<string>} - Secure URL of uploaded image
 */
function uploadToCloudinary(buffer, folder = 'xchange') {
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      { folder, resource_type: 'image', timeout: 120000 },
      (error, result) => {
        if (error) return reject(error);
        resolve(result.secure_url);
      }
    );
    stream.end(buffer);
  });
}

/**
 * Delete an image from Cloudinary using its secure URL.
 * Extracts the public_id (including folder path) from the URL.
 * @param {string} url - Cloudinary secure URL
 * @returns {Promise<object>} - Cloudinary destroy result
 */
function deleteFromCloudinary(url) {
  // Extract public_id from URL
  // URL format: https://res.cloudinary.com/<cloud>/image/upload/v<version>/<folder>/<id>.<ext>
  const match = url.match(/\/upload\/(?:v\d+\/)?(.+?)(?:\.[a-z]{2,4})?$/i);
  if (!match) return Promise.reject(new Error('Invalid Cloudinary URL: ' + url));
  const publicId = match[1]; // e.g. "xchange/abc123xyz"
  return cloudinary.uploader.destroy(publicId, { resource_type: 'image' });
}

module.exports = { uploadToCloudinary, deleteFromCloudinary };
