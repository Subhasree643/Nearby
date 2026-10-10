import express from 'express';
import {
  getZones,
  getZoneById,
  createZone,
  updateZone,
  deleteZone,
  checkServiceable,
  subscribeLaunchNotification,
  geocodeAddress,
  reverseGeocodeCoords
} from '../controllers/zoneController.js';
import { authMiddleware } from '../middleware/authMiddleware.js';
import { authorizeRoles } from '../middleware/roleMiddleware.js';

const router = express.Router();

// Public / Customer Routes
router.get('/', getZones);
router.post('/check-serviceable', checkServiceable);
router.post('/notify-launch', subscribeLaunchNotification);
router.get('/geocode', geocodeAddress);
router.get('/reverse-geocode', reverseGeocodeCoords);
router.get('/:id', getZoneById);

// Admin-Only Routes
router.post('/', authMiddleware, authorizeRoles('admin'), createZone);
router.put('/:id', authMiddleware, authorizeRoles('admin'), updateZone);
router.delete('/:id', authMiddleware, authorizeRoles('admin'), deleteZone);

export default router;
