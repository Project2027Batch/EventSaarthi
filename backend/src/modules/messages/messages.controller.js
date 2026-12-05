import { Conversation } from './conversation.model.js';
import { Message } from './message.model.js';
import { ApiError } from '../../utils/ApiError.js';
import { ApiResponse } from '../../utils/ApiResponse.js';
import { asyncHandler } from '../../utils/asyncHandler.js';

export const listConversations = asyncHandler(async (req, res) => {
  const conversations = await Conversation.find({ participants: req.user._id })
    .populate('participants', 'name role')
    .sort({ updatedAt: -1 });
  res.status(200).json(new ApiResponse(200, conversations, 'Conversations retrieved'));
});

export const listMessages = asyncHandler(async (req, res) => {
  const { conversationId } = req.validated.params;
  const { page, limit } = req.validated.query;
  const conversation = await Conversation.findOne({
    _id: conversationId,
    participants: req.user._id
  });
  if (!conversation) {
    throw new ApiError(404, 'Conversation not found');
  }

  const [messages, total] = await Promise.all([
    Message.find({ conversationId })
      .populate('senderId', 'name role')
      .sort({ createdAt: 1 })
      .skip((page - 1) * limit)
      .limit(limit),
    Message.countDocuments({ conversationId })
  ]);
  res.status(200).json(
    new ApiResponse(200, {
      messages,
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) }
    }, 'Messages retrieved')
  );
});
