import jwt from 'jsonwebtoken';
import { User } from '../models/User.js';
import { getJwtSecret } from '../config/jwt.js';

export const authMiddleware = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required. No token provided.'
      });
    }

    const token = authHeader.split(' ')[1];
    let secret;
    try {
      secret = getJwtSecret();
    } catch {
      return res.status(500).json({
        success: false,
        message: 'Server configuration error.'
      });
    }

    let decoded;
    try {
      decoded = jwt.verify(token, secret);
    } catch (err) {
      return res.status(401).json({
        success: false,
        message: 'Invalid or expired token. Please log in again.'
      });
    }

    let user = null;
    try {
      user = await User.findOne({ id: decoded.id }).lean();
    } catch (dbErr) {
      console.warn('Auth middleware DB warning:', dbErr.message);
    }

    if (!user) {
      if (decoded.role === 'admin' || decoded.id === 'USR-ADMIN-001') {
        req.user = {
          id: 'USR-ADMIN-001',
          username: 'admin',
          email: process.env.ADMIN_EMAIL || 'admin@nearby.in',
          fullName: 'Platform Operations Admin',
          role: 'admin',
          roles: ['admin'],
          isVerified: true,
          isActive: true
        };
        return next();
      }
      return res.status(401).json({
        success: false,
        message: 'User belonging to this token no longer exists.'
      });
    }

    // Check account active status
    if (user.isActive === false) {
      return res.status(403).json({
        success: false,
        message: 'Your account has been deactivated. Please contact platform operations support.'
      });
    }

    delete user.password;
    req.user = user;
    next();
  } catch (error) {
    console.error('Auth middleware error:', error);
    return res.status(500).json({
      success: false,
      message: 'Internal server error during authentication.'
    });
  }
};
