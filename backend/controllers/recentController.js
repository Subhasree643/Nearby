import { z } from 'zod';
import { RecentlyAccessed } from '../models/RecentlyAccessed.js';

export const getRecentlyAccessed = async (req, res) => {
  try {
    const userId = req.user.id;
    const items = await RecentlyAccessed.find({ user_id: userId })
      .sort({ accessed_at: -1 })
      .limit(8)
      .lean();

    return res.status(200).json({
      success: true,
      data: items || []
    });
  } catch (error) {
    console.error('Error fetching recently accessed:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to retrieve recently accessed items.'
    });
  }
};

export const addRecentlyAccessed = async (req, res) => {
  try {
    const recentSchema = z.object({
      itemType: z.string().min(1, 'Item type is required.'),
      itemId: z.string().min(1, 'Item ID is required.'),
      itemTitle: z.string().min(1, 'Item title is required.'),
      itemSubtitle: z.string().optional(),
      routeUrl: z.string().min(1, 'Route URL is required.')
    });

    const parsed = recentSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        message: parsed.error.issues[0]?.message || 'Missing required fields.'
      });
    }

    const userId = req.user.id;
    const { itemType, itemId, itemTitle, itemSubtitle, routeUrl } = parsed.data;

    // Remove any previous entry for the same item to keep it clean
    await RecentlyAccessed.deleteMany({ user_id: userId, item_id: itemId });

    await RecentlyAccessed.create({
      user_id: userId,
      item_type: itemType,
      item_id: itemId,
      item_title: itemTitle,
      item_subtitle: itemSubtitle || '',
      route_url: routeUrl,
      accessed_at: new Date()
    });

    return res.status(201).json({
      success: true,
      message: 'Item recorded in recently accessed.'
    });
  } catch (error) {
    console.error('Error adding recently accessed item:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to record accessed item.'
    });
  }
};
