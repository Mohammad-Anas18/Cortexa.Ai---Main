import { Conversation, IConversation } from '../models/Conversation.js';
import { Message, IMessage } from '../models/Message.js';
import mongoose from 'mongoose';

export class ChatService {
    static async getConversationsForUser(userId: string) {
        return await Conversation.find({ participants: userId })
            .populate('participants', 'name email avatar')
            .populate('lastMessage')
            .sort({ updatedAt: -1 });
    }

    static async startConversation(userId: string, data: any) {
        const { participantIds, scope, name, orgId, projectId } = data;

        // Ensure the creator is a participant
        const allParticipants = Array.from(new Set([...participantIds, userId]));

        // For DMs, check if already exists
        if (scope === 'GLOBAL_DM' && allParticipants.length === 2) {
            const existing = await Conversation.findOne({
                scope: 'GLOBAL_DM',
                participants: { $all: allParticipants, $size: 2 }
            });
            if (existing) return existing;
        }

        const conversation = new Conversation({
            participants: allParticipants,
            scope,
            name,
            orgId,
            projectId
        });

        await conversation.save();
        return conversation;
    }

    static async getMessages(conversationId: string) {
        return await Message.find({ conversationId })
            .populate('senderId', 'name email avatar')
            .sort({ createdAt: 1 });
    }

    static async sendMessage(userId: string, conversationId: string, data: any) {
        const { content, attachments } = data;

        const message = new Message({
            conversationId,
            senderId: userId,
            content,
            attachments
        });

        await message.save();

        // Update conversation last message
        await Conversation.findByIdAndUpdate(conversationId, {
            lastMessage: message._id,
            updatedAt: new Date()
        });

        return message.populate('senderId', 'name email avatar');
    }
}
