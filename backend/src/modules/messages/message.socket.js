import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import { User } from '../auth/user.model.js';
import { Booking } from '../bookings/booking.model.js';
import { Conversation } from './conversation.model.js';
import { Message } from './message.model.js';
import { userNotificationRoom } from '../notifications/notifications.service.js';
import { ApiError } from '../../utils/ApiError.js';
import {
  joinConversationSchema,
  markReadSchema,
  sendMessageSchema
} from './messages.validation.js';

function conversationRoom(conversationId) {
  return `conversation:${conversationId}`;
}

function getSocketToken(socket) {
  const authToken = socket.handshake.auth?.token;
  if (typeof authToken === 'string') {
    return authToken.startsWith('Bearer ') ? authToken.slice(7) : authToken;
  }
  const authorization = socket.handshake.headers.authorization;
  return typeof authorization === 'string' && authorization.startsWith('Bearer ')
    ? authorization.slice(7)
    : null;
}

export function configureMessageSocket(io) {
  io.use(async (socket, next) => {
    const token = getSocketToken(socket);
    if (!token) {
      return next(new Error('Authentication required'));
    }

    try {
      const payload = jwt.verify(token, process.env.JWT_ACCESS_SECRET);
      const user = await User.findById(payload.sub).select('_id role name');
      if (!user) {
        return next(new Error('User no longer exists'));
      }
      socket.data.user = user;
      return next();
    } catch (error) {
      if (error.name !== 'JsonWebTokenError' && error.name !== 'TokenExpiredError') {
        console.error('Socket authentication failed:', error);
        return next(new Error('Socket authentication unavailable'));
      }
      return next(new Error('Invalid or expired access token'));
    }
  });

  io.on('connection', (socket) => {
    const user = socket.data.user;
    socket.join(userNotificationRoom(user._id));

    socket.on('join_conversation', async (payload, acknowledge) => {
      try {
        const parsed = joinConversationSchema.safeParse(payload);
        if (!parsed.success) {
          throw new ApiError(400, 'Invalid conversation id');
        }
        const conversation = await Conversation.findOne({
          _id: parsed.data.conversationId,
          participants: user._id
        }).select('_id');
        if (!conversation) {
          throw new ApiError(404, 'Conversation not found');
        }
        await socket.join(conversationRoom(conversation._id.toString()));
        acknowledge?.({ success: true, conversationId: conversation._id });
      } catch (error) {
        reportSocketError(socket, acknowledge, error);
      }
    });

    socket.on('send_message', async (payload, acknowledge) => {
      try {
        const parsed = sendMessageSchema.safeParse(payload);
        if (!parsed.success) {
          throw new ApiError(400, 'Invalid message payload', parsed.error.issues);
        }
        const {
          conversationId,
          text,
          attachmentUrl,
          quoteRef
        } = parsed.data;
        const conversation = await Conversation.findOne({
          _id: conversationId,
          participants: user._id
        });
        if (!conversation) {
          throw new ApiError(404, 'Conversation not found');
        }

        if (quoteRef) {
          const booking = conversation.bookingRef
            ? await Booking.findOne({ _id: conversation.bookingRef, quoteId: quoteRef }).select('_id')
            : null;
          if (!booking) {
            throw new ApiError(400, 'Quote does not belong to this conversation');
          }
        }

        const message = await Message.create({
          conversationId: conversation._id,
          senderId: user._id,
          ...(text ? { text } : {}),
          ...(attachmentUrl ? { attachmentUrl } : {}),
          ...(quoteRef ? { quoteRef: new mongoose.Types.ObjectId(quoteRef) } : {})
        });
        conversation.lastMessage = text || 'Attachment';
        await conversation.save();

        const serializedMessage = await Message.findById(message._id)
          .populate('senderId', 'name role');
        io.to(conversationRoom(conversation._id.toString()))
          .emit('receive_message', serializedMessage);
        acknowledge?.({ success: true, data: serializedMessage });
      } catch (error) {
        reportSocketError(socket, acknowledge, error);
      }
    });

    socket.on('mark_read', async (payload, acknowledge) => {
      try {
        const parsed = markReadSchema.safeParse(payload);
        if (!parsed.success) {
          throw new ApiError(400, 'Invalid mark_read payload', parsed.error.issues);
        }
        const { conversationId, messageIds } = parsed.data;
        const conversation = await Conversation.findOne({
          _id: conversationId,
          participants: user._id
        }).select('_id');
        if (!conversation) {
          throw new ApiError(404, 'Conversation not found');
        }

        const filter = {
          conversationId: conversation._id,
          senderId: { $ne: user._id },
          isRead: false,
          ...(messageIds
            ? { _id: { $in: messageIds.map((id) => new mongoose.Types.ObjectId(id)) } }
            : {})
        };
        const unreadMessages = await Message.find(filter).select('_id').lean();
        const unreadIds = unreadMessages.map((message) => message._id);
        if (unreadIds.length) {
          await Message.updateMany(
            { _id: { $in: unreadIds }, isRead: false },
            { $set: { isRead: true } }
          );
        }
        const result = {
          conversationId: conversation._id,
          readerId: user._id,
          messageIds: unreadIds
        };
        socket.to(conversationRoom(conversation._id.toString())).emit('mark_read', result);
        acknowledge?.({ success: true, data: result });
      } catch (error) {
        reportSocketError(socket, acknowledge, error);
      }
    });
  });
}

function reportSocketError(socket, acknowledge, error) {
  const message = error instanceof ApiError
    ? error.message
    : 'Unable to process message event';
  if (!(error instanceof ApiError)) {
    console.error('Message socket event failed:', error);
  }
  const result = { success: false, message };
  if (typeof acknowledge === 'function') acknowledge(result);
  socket.emit('message_error', result);
}
