import express from 'express';
import { AdvancedChatController } from '../controllers/advanced-chat.controller.js';
import { authenticate } from '../middleware/auth.js';

const router = express.Router();

// All chat routes are protected
router.use(authenticate);

// Conversation routes
router.get('/conversations', AdvancedChatController.getConversations);
router.post('/conversations/dm', AdvancedChatController.createOrGetDM);
router.post('/conversations/group', AdvancedChatController.createGroup);
router.post('/conversations/channel', AdvancedChatController.createChannel);
router.post('/conversations/:conversationId/add-users', AdvancedChatController.addUsers);
router.post('/conversations/:conversationId/remove-user', AdvancedChatController.removeUser);

// Message routes
router.get('/conversations/:conversationId/messages', AdvancedChatController.getMessages);
router.post('/conversations/:conversationId/messages', AdvancedChatController.sendMessage);
router.patch('/messages/:messageId', AdvancedChatController.editMessage);
router.delete('/messages/:messageId', AdvancedChatController.deleteMessage);
router.get('/conversations/:conversationId/search', AdvancedChatController.searchMessages);

// Reaction routes
router.post('/messages/:messageId/react', AdvancedChatController.reactToMessage);

export default router;
