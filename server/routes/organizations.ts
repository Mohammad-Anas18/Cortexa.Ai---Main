import express from 'express';
import { OrganizationController } from '../controllers/organization.controller.js';
import { authenticate } from '../middleware/auth.js';

const router = express.Router();

/**
 * @route   POST /api/organizations
 * @desc    Initialize or Update Elite Organization Profile
 * @access  Public (Handles both new and existing users)
 */
router.post('/', OrganizationController.register);

// Get All Organizations for User
router.get('/', authenticate, OrganizationController.getAllForUser);

// Get Organization (Protected)
router.get('/:id', authenticate, OrganizationController.getById);


export default router;
