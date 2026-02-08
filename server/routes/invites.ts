import express from 'express';
import { InviteController } from '../controllers/invite.controller.js';
import { authenticate } from '../middleware/auth.js';

const router = express.Router();

/**
 * @route   POST /api/invites
 * @desc    Create a new invite (Advanced)
 * @access  Private
 */
router.post('/', authenticate, InviteController.create);
router.post('/:id/accept', InviteController.accept);
router.post('/join-by-code', InviteController.joinByCode);

export default router;
