import { Notification } from './notification.model.js';
import { ApiError } from '../../utils/ApiError.js';
import { ApiResponse } from '../../utils/ApiResponse.js';
import { asyncHandler } from '../../utils/asyncHandler.js';

export const listNotifications = asyncHandler(async (req, res) => {
  const { page, limit } = req.validated.query;
  const filter = { userId: req.user._id };
  const [notifications, total, unreadCount] = await Promise.all([
    Notification.find(filter)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit),
    Notification.countDocuments(filter),
    Notification.countDocuments({ ...filter, isRead: false })
  ]);
  res.status(200).json(
    new ApiResponse(200, {
      notifications,
      unreadCount,
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) }
    }, 'Notifications retrieved')
  );
});

export const markNotificationRead = asyncHandler(async (req, res) => {
  const notification = await Notification.findOneAndUpdate(
    { _id: req.validated.params.id, userId: req.user._id },
    { $set: { isRead: true } },
    { new: true, runValidators: true }
  );
  if (!notification) {
    throw new ApiError(404, 'Notification not found');
  }
  res.status(200).json(new ApiResponse(200, notification, 'Notification marked as read'));
});

export const markAllNotificationsRead = asyncHandler(async (req, res) => {
  const result = await Notification.updateMany(
    { userId: req.user._id, isRead: false },
    { $set: { isRead: true } }
  );
  res.status(200).json(
    new ApiResponse(200, { updatedCount: result.modifiedCount }, 'Notifications marked as read')
  );
});
