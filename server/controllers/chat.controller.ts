import { Request, Response } from 'express';
import { ChatService } from '../services/chat.service.js';
import { AuthRequest } from '../middleware/auth.js';
import { io } from '../index.js';

export class ChatController {
    static async getConversations(req: AuthRequest, res: Response) {
        try {
            if (!req.user) return res.status(401).json({ error: 'Unauthorized' });
            const conversations = await ChatService.getConversationsForUser(req.user._id.toString());
            res.json({ conversations });
        } catch (error: any) {
            console.error('Get Conversations Error:', error);
            res.status(500).json({ error: error.message || 'Failed to fetch conversations' });
        }
    }

    static async startConversation(req: AuthRequest, res: Response) {
        try {
            if (!req.user) return res.status(401).json({ error: 'Unauthorized' });
            const conversation = await ChatService.startConversation(req.user._id.toString(), req.body);
            res.status(201).json({ conversation });
        } catch (error: any) {
            console.error('Start Conversation Error:', error);
            res.status(500).json({ error: error.message || 'Failed to start conversation' });
        }
    }

    static async getMessages(req: AuthRequest, res: Response) {
        try {
            if (!req.user) return res.status(401).json({ error: 'Unauthorized' });
            const messages = await ChatService.getMessages(req.params.conversationId);
            res.json({ messages });
        } catch (error: any) {
            console.error('Get Messages Error:', error);
            res.status(500).json({ error: error.message || 'Failed to fetch messages' });
        }
    }

    static async sendMessage(req: AuthRequest, res: Response) {
        try {
            if (!req.user) return res.status(401).json({ error: 'Unauthorized' });

            const conversationId = req.params.conversationId;
            const message = await ChatService.sendMessage(req.user._id.toString(), conversationId, req.body);

            // Emit real-time event
            io.to(`chat:${conversationId}`).emit('new_message', {
                conversationId,
                message
            });

            res.status(201).json({ message });
        } catch (error: any) {
            console.error('Send Message Error:', error);
            res.status(201).json({ message });
        } catch (error: any) {
            console.error('Send Message Error:', error);
            res.status(500).json({ error: error.message || 'Failed to send message' });
        }
    }

    static async generateAIResponse(req: Request, res: Response) {
        try {
            const { message, history } = req.body;
            if (!message) return res.status(400).json({ error: 'Message is required' });

            // Import dynamically to avoid circular deps if any, or just standard import
            const { GeminiService } = await import('../services/gemini.service.js');

            const response = await GeminiService.generateResponse(message, history);
            res.json({ response });
        } catch (error: any) {
            console.error('AI Generation Error:', error);
            res.status(500).json({ error: 'Failed to generate response' });
        }
    }
}
