import { Notification } from './notification.model.js';

let notificationSocketServer;

export function setNotificationSocketServer(io) {
  notificationSocketServer = io;
}

export function userNotificationRoom(userId) {
  return `user:${userId}`;
}

export async function createNotification({
  userId,
  title,
  message,
  type,
  referenceId
}) {
  const notification = await Notification.create({
    userId,
    title,
    message,
    type,
    ...(referenceId ? { referenceId } : {})
  });

  notificationSocketServer
    ?.to(userNotificationRoom(userId))
    .emit('new_notification', notification);

  return notification;
}
