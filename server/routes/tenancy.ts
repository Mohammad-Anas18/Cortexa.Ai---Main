import express from 'express';
import { TenancyController } from '../controllers/tenancy.controller.js';
import { authenticate } from '../middleware/auth.js';
import { AuthController } from '../controllers/auth.controller.js';

import { OrganizationController } from '../controllers/organization.controller.js';
import { ProjectController } from '../controllers/project.controller.js';

const router = express.Router();

/**
 * @route   POST /api/tenancy/login
 * @desc    Default Login (Legacy support, defaults to Organization)
 */
router.post('/login', OrganizationController.login);

/**
 * @route   POST /api/tenancy/login/organization
 * @desc    Strict Organization Login
 */
router.post('/login/organization', OrganizationController.login);

/**
 * @route   POST /api/tenancy/login/project
 * @desc    Strict Project Login
 */
router.post('/login/project', ProjectController.login);

/**
 * @route   GET /api/tenancy/context/organization/:orgId
 * @desc    Load Organization Context (Strictly from Organization Table)
 * @access  Private
 */
router.get('/context/organization/:orgId', authenticate, TenancyController.getOrganizationContext);

/**
 * @route   GET /api/tenancy/context/project/:projectId
 * @desc    Load Project Context (Strictly from Project Table)
 * @access  Private
 */
router.get('/context/project/:projectId', authenticate, TenancyController.getProjectContext);

export default router;
