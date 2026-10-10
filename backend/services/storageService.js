import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';
import { getJwtSecret } from '../config/jwt.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Base directory for secure local uploads (Non-production only)
const UPLOADS_DIR = path.resolve(__dirname, '../uploads/documents');

// Ensure local storage directory exists in non-production
if (process.env.NODE_ENV !== 'production' && !fs.existsSync(UPLOADS_DIR)) {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

/**
 * Checks whether production-grade cloud storage (Cloudinary or AWS S3) is configured
 */
export const isCloudStorageConfigured = () => {
  const hasCloudinary = Boolean(
    process.env.CLOUDINARY_CLOUD_NAME &&
    process.env.CLOUDINARY_API_KEY &&
    process.env.CLOUDINARY_API_SECRET
  );
  const hasS3 = Boolean(
    process.env.AWS_ACCESS_KEY_ID &&
    process.env.AWS_SECRET_ACCESS_KEY &&
    process.env.AWS_S3_BUCKET
  );
  return hasCloudinary || hasS3;
};

/**
 * Validate storage configuration at startup
 * In production, require Cloudinary or S3 configuration (fail startup if missing)
 */
export const validateStorageConfig = () => {
  if (process.env.NODE_ENV === 'production' && !isCloudStorageConfigured()) {
    throw new Error(
      'Production storage error: Cloudinary or S3 configuration is required in production because Render disks are ephemeral.'
    );
  }
};

/**
 * Generate a time-limited HMAC signed URL for secure document access
 * @param {string} filename - Stored filename
 * @param {number} expiresInSeconds - Default 3600 (1 hour)
 */
export const generateSignedDocumentUrl = (filename, expiresInSeconds = 3600) => {
  const secret = getJwtSecret();
  const expires = Math.floor(Date.now() / 1000) + expiresInSeconds;
  const signature = crypto
    .createHmac('sha256', secret)
    .update(`${filename}:${expires}`)
    .digest('hex');

  const backendUrl = process.env.BACKEND_URL || `http://localhost:${process.env.PORT || 5000}`;
  return `${backendUrl}/api/uploads/document/${encodeURIComponent(filename)}?token=${signature}&expires=${expires}`;
};

/**
 * Verify a signed URL token for document access
 */
export const verifySignedDocumentToken = (filename, token, expires) => {
  if (!token || !expires) return false;

  const expTime = parseInt(expires, 10);
  if (isNaN(expTime) || Math.floor(Date.now() / 1000) > expTime) {
    return false; // Token expired
  }

  const secret = getJwtSecret();
  const expectedSig = crypto
    .createHmac('sha256', secret)
    .update(`${filename}:${expTime}`)
    .digest('hex');

  const tokenBuf = Buffer.from(token);
  const expectedBuf = Buffer.from(expectedSig);

  if (tokenBuf.length !== expectedBuf.length) {
    return false;
  }

  return crypto.timingSafeEqual(tokenBuf, expectedBuf);
};

/**
 * Save an uploaded document buffer to storage
 * In production, requires Cloudinary or S3. Local disk is allowed only when NODE_ENV !== 'production'.
 */
export const storeDocument = async (file, options = {}) => {
  const { docType = 'kyc', userId = 'usr' } = options;

  // In production, reject immediately if cloud storage is not configured
  if (process.env.NODE_ENV === 'production' && !isCloudStorageConfigured()) {
    throw new Error(
      'Production storage error: Cloudinary or S3 configuration is required in production because Render disks are ephemeral.'
    );
  }

  // 1. Cloudinary Integration (if configured in environment)
  if (process.env.CLOUDINARY_CLOUD_NAME && process.env.CLOUDINARY_API_KEY && process.env.CLOUDINARY_API_SECRET) {
    try {
      const cloudinary = await import('cloudinary');
      cloudinary.v2.config({
        cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
        api_key: process.env.CLOUDINARY_API_KEY,
        api_secret: process.env.CLOUDINARY_API_SECRET,
        secure: true
      });

      return await new Promise((resolve, reject) => {
        const uploadStream = cloudinary.v2.uploader.upload_stream(
          {
            folder: `nearby_kyc/${docType}`,
            resource_type: 'auto',
            type: 'authenticated'
          },
          (err, result) => {
            if (err) return reject(err);
            resolve({
              success: true,
              storageType: 'cloudinary',
              url: result.secure_url,
              publicId: result.public_id,
              filename: result.public_id,
              mimeType: file.mimetype,
              size: file.size
            });
          }
        );
        uploadStream.end(file.buffer);
      });
    } catch (err) {
      if (process.env.NODE_ENV === 'production') {
        throw new Error(`Cloud storage upload failed: ${err.message}`);
      }
      console.warn('Cloudinary upload fallback to local storage:', err.message);
    }
  }

  // 2. Local Secure Storage (Allowed ONLY when NODE_ENV !== 'production')
  if (process.env.NODE_ENV === 'production') {
    throw new Error('Local disk storage is strictly disallowed in production environment.');
  }

  if (!fs.existsSync(UPLOADS_DIR)) {
    fs.mkdirSync(UPLOADS_DIR, { recursive: true });
  }

  const ext = path.extname(file.originalname).toLowerCase() || '.png';
  const randomSuffix = crypto.randomBytes(16).toString('hex');
  const safeFilename = `${docType}_${userId}_${Date.now()}_${randomSuffix}${ext}`;
  const filePath = path.join(UPLOADS_DIR, safeFilename);

  await fs.promises.writeFile(filePath, file.buffer);

  const signedUrl = generateSignedDocumentUrl(safeFilename);

  return {
    success: true,
    storageType: 'local_secure',
    filename: safeFilename,
    url: signedUrl,
    directPath: `/api/uploads/document/${safeFilename}`,
    mimeType: file.mimetype,
    size: file.size
  };
};

/**
 * Get absolute local path for a stored document (non-production only)
 */
export const getDocumentFilePath = (filename) => {
  const safeName = path.basename(filename);
  const targetPath = path.join(UPLOADS_DIR, safeName);
  if (fs.existsSync(targetPath)) {
    return targetPath;
  }
  return null;
};

export default {
  isCloudStorageConfigured,
  validateStorageConfig,
  storeDocument,
  generateSignedDocumentUrl,
  verifySignedDocumentToken,
  getDocumentFilePath
};
