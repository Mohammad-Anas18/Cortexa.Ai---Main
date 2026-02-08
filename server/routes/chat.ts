import express from 'express';
import { ChatController } from '../controllers/chat.controller.js';
import { authenticate } from '../middleware/auth.js';

const router = express.Router();

// All chat routes are protected
router.use(authenticate);

router.get('/conversations', ChatController.getConversations);
router.post('/conversations', ChatController.startConversation);
router.get('/conversations/:conversationId/messages', ChatController.getMessages);
router.post('/conversations/:conversationId/messages', ChatController.sendMessage);
router.post('/generate', ChatController.generateAIResponse);

export default router;
