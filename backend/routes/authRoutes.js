import express from 'express';
import rateLimit from 'express-rate-limit';
import {
  register,
  login,
  googleAuth,
  getMe,
  logout,
  refreshToken,
  verifyEmail,
  forgotPassword,
  resetPassword,
  updateProfile,
  changePassword,
  switchRole,
  getPendingApprovals,
  reviewApproval,
  getAdminUsers,
  toggleUserActive,
  toggleUserVerification,
  deleteAdminUser,
  getSavedAddresses,
  saveAddress,
  deleteAddress,
  setDefaultAddress
} from '../controllers/authController.js';
import { saveUserFcmToken, removeUserFcmToken } from '../services/notificationService.js';
import { authMiddleware } from '../middleware/authMiddleware.js';
import { roleMiddleware } from '../middleware/roleMiddleware.js';

const router = express.Router();

// Strict Rate Limiters
const isDev = process.env.NODE_ENV !== 'production';

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: isDev ? 1000 : 30, // max 30 login attempts in prod, 1000 in dev
  skip: () => isDev,
  message: {
    success: false,
    message: 'Too many login attempts from this IP. Please try again after 15 minutes.'
  },
  standardHeaders: true,
  legacyHeaders: false
});

const registerLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: isDev ? 1000 : 30,
  skip: () => isDev,
  message: {
    success: false,
    message: 'Too many account creation attempts. Please try again later.'
  },
  standardHeaders: true,
  legacyHeaders: false
});

const forgotPasswordLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: isDev ? 100 : 10,
  skip: () => isDev,
  message: {
    success: false,
    message: 'Too many password reset requests. Please wait 15 minutes before trying again.'
  },
  standardHeaders: true,
  legacyHeaders: false
});

// Authentication Routes
router.post('/register', registerLimiter, register);
router.post('/login', loginLimiter, login);
router.post('/google', googleAuth);
router.get('/verify-email', verifyEmail);
router.post('/forgot-password', forgotPasswordLimiter, forgotPassword);
router.post('/reset-password', resetPassword);
router.post('/refresh', refreshToken);
router.get('/me', authMiddleware, getMe);
router.post('/logout', authMiddleware, logout);

// Profile & Password (Protected by authMiddleware)
router.put('/profile', authMiddleware, updateProfile);
router.put('/change-password', authMiddleware, changePassword);
router.post('/switch-role', authMiddleware, switchRole);

// Saved Addresses (Protected by authMiddleware)
router.get('/addresses', authMiddleware, getSavedAddresses);
router.post('/addresses', authMiddleware, saveAddress);
router.delete('/addresses/:addressId', authMiddleware, deleteAddress);
router.put('/addresses/:addressId/default', authMiddleware, setDefaultAddress);

// Admin Control Tower Routes (Admin Only)
router.get('/admin/approvals', authMiddleware, roleMiddleware(['admin']), getPendingApprovals);
router.put('/admin/approvals/:id', authMiddleware, roleMiddleware(['admin']), reviewApproval);
router.get('/admin/users', authMiddleware, roleMiddleware(['admin']), getAdminUsers);
router.put('/admin/users/:id/verify', authMiddleware, roleMiddleware(['admin']), toggleUserVerification);
router.put('/admin/users/:id/toggle-active', authMiddleware, roleMiddleware(['admin']), toggleUserActive);
router.delete('/admin/users/:id', authMiddleware, roleMiddleware(['admin']), deleteAdminUser);
// Web Push Notification Tokens (Protected by authMiddleware)
router.post('/fcm-token', authMiddleware, async (req, res) => {
  const { token } = req.body;
  if (!token) return res.status(400).json({ success: false, message: 'Token is required.' });
  const ok = await saveUserFcmToken(req.user.id, token);
  return res.status(200).json({ success: ok, message: ok ? 'FCM token saved successfully.' : 'Failed to save token.' });
});

router.delete('/fcm-token', authMiddleware, async (req, res) => {
  const { token } = req.body;
  if (!token) return res.status(400).json({ success: false, message: 'Token is required.' });
  const ok = await removeUserFcmToken(req.user.id, token);
  return res.status(200).json({ success: ok, message: ok ? 'FCM token removed.' : 'Failed to remove token.' });
});

export default router;
