import express from 'express';
import multer from 'multer';
import path from 'path';
import crypto from 'crypto';
import jwt from 'jsonwebtoken';
import { authMiddleware } from '../middleware/authMiddleware.js';
import { roleMiddleware } from '../middleware/roleMiddleware.js';
import { getJwtSecret } from '../config/jwt.js';
import {
  storeDocument,
  generateSignedDocumentUrl,
  verifySignedDocumentToken,
  getDocumentFilePath
} from '../services/storageService.js';

const router = express.Router();

// Configure Multer for In-Memory buffering with strict whitelist & 5MB limit
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 5 * 1024 * 1024 // 5 MB maximum
  },
  fileFilter: (req, file, cb) => {
    const allowedMimes = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'];
    const allowedExts = ['.jpg', '.jpeg', '.png', '.webp', '.pdf'];

    const ext = path.extname(file.originalname).toLowerCase();
    if (allowedMimes.includes(file.mimetype) && allowedExts.includes(ext)) {
      cb(null, true);
    } else {
      cb(new Error('Invalid file type. Only JPEG, PNG, WEBP, and PDF documents are allowed.'), false);
    }
  }
});

// Helper middleware to accept either 'document' or 'file' field
const uploadSingleFile = (req, res, next) => {
  upload.fields([
    { name: 'document', maxCount: 1 },
    { name: 'file', maxCount: 1 }
  ])(req, res, (err) => {
    if (err) return next(err);
    if (!req.file) {
      req.file = req.files?.document?.[0] || req.files?.file?.[0];
    }
    next();
  });
};

/**
 * Handle document upload (Used by both unauthenticated signup flows and authenticated partner dashboard)
 */
const handleDocumentUpload = async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        code: 'NO_FILE_UPLOADED',
        message: 'Please provide a file to upload under field name "document" or "file".'
      });
    }

    // Optional user ID from auth token or random ID for signup
    let userId = 'anon';
    if (req.headers.authorization) {
      try {
        const rawToken = req.headers.authorization.replace(/^Bearer\s+/i, '');
        const decoded = jwt.verify(rawToken, getJwtSecret());
        userId = decoded.id || decoded.userId || 'usr';
      } catch {
        // Continue with anonymous signup id
      }
    }

    if (userId === 'anon') {
      userId = `signup_${crypto.randomBytes(4).toString('hex')}`;
    }

    const docType = req.body.docType || 'kyc_proof';
    const stored = await storeDocument(req.file, {
      docType,
      userId
    });

    return res.status(201).json({
      success: true,
      message: 'Document stored securely.',
      url: stored.url,
      data: {
        url: stored.url,
        filename: stored.filename,
        storageType: stored.storageType,
        size: stored.size,
        mimeType: stored.mimeType
      }
    });
  } catch (err) {
    next(err);
  }
};

/**
 * Upload Partner KYC Document (Driving License, ID, Shop Photo, Owner ID)
 * Accessible during signup and for authenticated partners
 */
router.post('/', uploadSingleFile, handleDocumentUpload);
router.post('/kyc-document', uploadSingleFile, handleDocumentUpload);

/**
 * View / Download Stored Document via Signed URL or Admin Access
 */
router.get('/document/:filename', (req, res, next) => {
  try {
    const { filename } = req.params;
    const { token, expires } = req.query;

    let isAuthorized = false;

    // 1. Verify via Signed URL Token
    if (token && expires) {
      isAuthorized = verifySignedDocumentToken(filename, token, expires);
    }

    // 2. Alternatively, verify via Bearer Token header if authenticated admin
    if (!isAuthorized && req.headers.authorization) {
      try {
        const rawToken = req.headers.authorization.replace(/^Bearer\s+/i, '');
        const decoded = jwt.verify(rawToken, getJwtSecret());
        if (decoded.role === 'admin') {
          isAuthorized = true;
        }
      } catch {
        // Invalid token
      }
    }

    if (!isAuthorized) {
      return res.status(403).json({
        success: false,
        code: 'ACCESS_DENIED',
        message: 'Invalid, missing, or expired signed URL token. Document access forbidden.'
      });
    }

    const filePath = getDocumentFilePath(filename);
    if (!filePath) {
      return res.status(404).json({
        success: false,
        code: 'DOCUMENT_NOT_FOUND',
        message: 'Requested document could not be found on storage server.'
      });
    }

    return res.sendFile(filePath);
  } catch (err) {
    next(err);
  }
});

/**
 * Admin: Generate a fresh signed URL for any partner KYC document
 */
router.post(
  '/signed-url',
  authMiddleware,
  roleMiddleware(['admin']),
  (req, res) => {
    const { filename, expiresInSeconds = 3600 } = req.body;
    if (!filename) {
      return res.status(400).json({
        success: false,
        message: 'Filename is required to generate signed access URL.'
      });
    }

    const signedUrl = generateSignedDocumentUrl(filename, Number(expiresInSeconds));
    return res.status(200).json({
      success: true,
      data: {
        signedUrl,
        expiresInSeconds: Number(expiresInSeconds)
      }
    });
  }
);

export default router;
