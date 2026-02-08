import { Request, Response } from 'express';
import { Conversation } from '../models/Conversation.js';
import { Message } from '../models/Message.js';
import { User } from '../models/User.js';
import crypto from 'crypto';

export class AdvancedChatController {
    /**
     * Get all conversations for a workspace with filtering
     */
    static async getConversations(req: Request, res: Response) {
        try {
            const { workspaceId, scope, search } = req.query;
            const userId = req.body.userId || (req as any).user?._id;

            const query: any = {};
            if (workspaceId) query.orgId = workspaceId;
            if (scope) query.scope = scope;

            let conversations = await Conversation.find(query)
                .populate('participants', 'full_name email avatar')
                .populate('lastMessage')
                .sort({ updatedAt: -1 });

            if (search) {
                const searchStr = (search as string).toLowerCase();
                conversations = conversations.filter(
                    (c) =>
                        c.name?.toLowerCase().includes(searchStr) ||
                        c.description?.toLowerCase().includes(searchStr)
                );
            }

            res.json({
                success: true,
                conversations,
                count: conversations.length
            });
        } catch (error: any) {
            console.error('[Chat] Get conversations error:', error);
            res.status(500).json({
                success: false,
                error: error.message
            });
        }
    }

    /**
     * Create or get direct message conversation
     */
    static async createOrGetDM(req: Request, res: Response) {
        try {
            const { recipientId, workspaceId } = req.body;
            const userId = (req as any).user?._id;

            if (!recipientId || !workspaceId || !userId) {
                return res.status(400).json({
                    success: false,
                    error: 'Missing required fields'
                });
            }

            // Check if conversation already exists
            let conversation = await Conversation.findOne({
                $and: [
                    { orgId: workspaceId },
                    { scope: 'GLOBAL_DM' },
                    { participants: { $all: [userId, recipientId] } }
                ]
            }).populate('participants', 'full_name email avatar');

            if (conversation) {
                return res.json({
                    success: true,
                    conversation,
                    created: false
                });
            }

            // Create new conversation
            conversation = new Conversation({
                participants: [userId, recipientId],
                scope: 'GLOBAL_DM',
                orgId: workspaceId
            });

            await conversation.save();
            await conversation.populate('participants', 'full_name email avatar');

            res.json({
                success: true,
                conversation,
                created: true
            });
        } catch (error: any) {
            console.error('[Chat] Create DM error:', error);
            res.status(500).json({
                success: false,
                error: error.message
            });
        }
    }

    /**
     * Create group conversation
     */
    static async createGroup(req: Request, res: Response) {
        try {
            const { participantIds, name, workspaceId, description } = req.body;
            const userId = (req as any).user?._id;

            if (!participantIds || !Array.isArray(participantIds) || participantIds.length < 1) {
                return res.status(400).json({
                    success: false,
                    error: 'At least 1 other participant required'
                });
            }

            const allParticipants = [userId, ...participantIds];

            const conversation = new Conversation({
                participants: allParticipants,
                scope: 'GLOBAL_DM',
                name: name || `Group Chat`,
                description,
                orgId: workspaceId,
                isGroup: true
            });

            await conversation.save();
            await conversation.populate('participants', 'full_name email avatar');

            res.json({
                success: true,
                conversation,
                created: true
            });
        } catch (error: any) {
            console.error('[Chat] Create group error:', error);
            res.status(500).json({
                success: false,
                error: error.message
            });
        }
    }

    /**
     * Create project/team channel
     */
    static async createChannel(req: Request, res: Response) {
        try {
            const { name, description, participantIds, workspaceId, projectId } = req.body;

            const conversation = new Conversation({
                name,
                description,
                participants: participantIds || [],
                scope: 'PROJECT_TEAM',
                orgId: workspaceId,
                projectId
            });

            await conversation.save();
            await conversation.populate('participants', 'full_name email avatar');

            res.json({
                success: true,
                conversation
            });
        } catch (error: any) {
            console.error('[Chat] Create channel error:', error);
            res.status(500).json({
                success: false,
                error: error.message
            });
        }
    }

    /**
     * Add users to conversation
     */
    static async addUsers(req: Request, res: Response) {
        try {
            const { conversationId } = req.params;
            const { userIds } = req.body;

            if (!Array.isArray(userIds) || userIds.length === 0) {
                return res.status(400).json({
                    success: false,
                    error: 'userIds must be a non-empty array'
                });
            }

            const conversation = await Conversation.findByIdAndUpdate(
                conversationId,
                { $addToSet: { participants: { $each: userIds } } },
                { new: true }
            ).populate('participants', 'full_name email avatar');

            res.json({
                success: true,
                conversation
            });
        } catch (error: any) {
            console.error('[Chat] Add users error:', error);
            res.status(500).json({
                success: false,
                error: error.message
            });
        }
    }

    /**
     * Remove user from conversation
     */
    static async removeUser(req: Request, res: Response) {
        try {
            const { conversationId } = req.params;
            const { userId } = req.body;

            const conversation = await Conversation.findByIdAndUpdate(
                conversationId,
                { $pull: { participants: userId } },
                { new: true }
            ).populate('participants', 'full_name email avatar');

            res.json({
                success: true,
                conversation
            });
        } catch (error: any) {
            console.error('[Chat] Remove user error:', error);
            res.status(500).json({
                success: false,
                error: error.message
            });
        }
    }

    /**
     * Get messages with pagination
     */
    static async getMessages(req: Request, res: Response) {
        try {
            const { conversationId } = req.params;
            const { limit = 50, skip = 0 } = req.query;

            const messages = await Message.find({ conversationId })
                .populate('senderId', 'full_name email avatar')
                .sort({ createdAt: -1 })
                .limit(Number(limit))
                .skip(Number(skip));

            const totalMessages = await Message.countDocuments({ conversationId });

            res.json({
                success: true,
                messages: messages.reverse(),
                totalMessages,
                pagination: { limit: Number(limit), skip: Number(skip) }
            });
        } catch (error: any) {
            console.error('[Chat] Get messages error:', error);
            res.status(500).json({
                success: false,
                error: error.message
            });
        }
    }

    /**
     * Send message
     */
    static async sendMessage(req: Request, res: Response) {
        try {
            const { conversationId } = req.params;
            const { content, attachments } = req.body;
            const senderId = (req as any).user?._id;

            if (!conversationId || !senderId || !content?.trim()) {
                return res.status(400).json({
                    success: false,
                    error: 'Missing required fields'
                });
            }

            const message = new Message({
                _id: crypto.randomUUID(),
                conversationId,
                senderId,
                content: content.trim(),
                attachments: attachments || [],
                createdAt: new Date(),
                updatedAt: new Date()
            });

            await message.save();
            await message.populate('senderId', 'full_name email avatar');

            // Update lastMessage in conversation
            await Conversation.findByIdAndUpdate(conversationId, {
                lastMessage: message._id,
                updatedAt: new Date()
            });

            res.json({
                success: true,
                message
            });
        } catch (error: any) {
            console.error('[Chat] Send message error:', error);
            res.status(500).json({
                success: false,
                error: error.message
            });
        }
    }

    /**
     * Edit message
     */
    static async editMessage(req: Request, res: Response) {
        try {
            const { messageId } = req.params;
            const { content } = req.body;
            const userId = (req as any).user?._id;

            const message = await Message.findById(messageId);

            if (!message) {
                return res.status(404).json({
                    success: false,
                    error: 'Message not found'
                });
            }

            if (message.senderId.toString() !== userId.toString()) {
                return res.status(403).json({
                    success: false,
                    error: 'You can only edit your own messages'
                });
            }

            const updated = await Message.findByIdAndUpdate(
                messageId,
                { content, updatedAt: new Date(), isEdited: true },
                { new: true }
            ).populate('senderId', 'full_name email avatar');

            res.json({
                success: true,
                message: updated
            });
        } catch (error: any) {
            console.error('[Chat] Edit message error:', error);
            res.status(500).json({
                success: false,
                error: error.message
            });
        }
    }

    /**
     * Delete message
     */
    static async deleteMessage(req: Request, res: Response) {
        try {
            const { messageId } = req.params;
            const userId = (req as any).user?._id;

            const message = await Message.findById(messageId);

            if (!message) {
                return res.status(404).json({
                    success: false,
                    error: 'Message not found'
                });
            }

            if (message.senderId.toString() !== userId.toString()) {
                return res.status(403).json({
                    success: false,
                    error: 'You can only delete your own messages'
                });
            }

            await Message.findByIdAndDelete(messageId);

            res.json({
                success: true,
                message: 'Message deleted'
            });
        } catch (error: any) {
            console.error('[Chat] Delete message error:', error);
            res.status(500).json({
                success: false,
                error: error.message
            });
        }
    }

    /**
     * Search messages in conversation
     */
    static async searchMessages(req: Request, res: Response) {
        try {
            const { conversationId } = req.params;
            const { q } = req.query;

            if (!q) {
                return res.status(400).json({
                    success: false,
                    error: 'Search query required'
                });
            }

            const messages = await Message.find({
                conversationId,
                content: { $regex: q, $options: 'i' }
            })
                .populate('senderId', 'full_name email avatar')
                .limit(50);

            res.json({
                success: true,
                messages,
                count: messages.length
            });
        } catch (error: any) {
            console.error('[Chat] Search messages error:', error);
            res.status(500).json({
                success: false,
                error: error.message
            });
        }
    }

    /**
     * React to message (emoji)
     */
    static async reactToMessage(req: Request, res: Response) {
        try {
            const { messageId } = req.params;
            const { emoji } = req.body;
            const userId = (req as any).user?._id;

            const message = await Message.findById(messageId);

            if (!message) {
                return res.status(404).json({
                    success: false,
                    error: 'Message not found'
                });
            }

            if (!message.reactions) {
                message.reactions = {};
            }

            if (!message.reactions[emoji]) {
                message.reactions[emoji] = [];
            }

            if (!message.reactions[emoji].includes(userId.toString())) {
                message.reactions[emoji].push(userId.toString());
            }

            await message.save();

            res.json({
                success: true,
                message
            });
        } catch (error: any) {
            console.error('[Chat] React to message error:', error);
            res.status(500).json({
                success: false,
                error: error.message
            });
        }
    }
}
