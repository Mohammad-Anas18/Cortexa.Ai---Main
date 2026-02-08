import { Request, Response } from 'express';
import { OrganizationService } from '../services/organization.service.js';
import { ProjectService } from '../services/project.service.js';
import { AuthService } from '../services/auth.service.js';
import { generateToken, AuthRequest } from '../middleware/auth.js';
import { OrganizationAccount } from '../models/OrganizationAccount.js';

export class OrganizationController {

    /**
     * Professional Organization Registration
     * Targets Organization_Accounts table.
     */
    static async register(req: Request, res: Response) {
        try {
            const {
                name, adminName, adminEmail, password,
                industry, size, country, coords, services
            } = req.body;

            // 1. Validation
            if (!name || !adminEmail || !password) {
                return res.status(400).json({ error: 'Missing critical registration data' });
            }

            // 2. Handle Organization Registration (Targets OrganizationAccount)
            const result = await AuthService.registerOrganization(req.body);

            res.status(201).json({
                message: 'Organization Account Initialized',
                organization: result.organization,
                token: result.token,
                user: result.user
            });

        } catch (error: any) {
            console.error('Organization Registration Error:', error);
            const status = error.message.includes('already registered') ? 401 : 500;
            res.status(status).json({ error: error.message || 'Initialization failed' });
        }
    }

    /**
     * Admin Login (Targets OrganizationAccount)
     */
    static async login(req: Request, res: Response) {
        try {
            const result = await AuthService.adminLogin(req.body);
            res.json(result);
        } catch (error: any) {
            console.error('Organization Login Error:', error);
            const status = error.message === 'Invalid credentials' ? 401 : 500;
            res.status(status).json({ error: error.message || 'Login failed' });
        }
    }

    /**
     * Get All Organizations for Admin
     */
    static async getAllForUser(req: AuthRequest, res: Response) {
        try {
            if (!req.user) return res.status(401).json({ error: 'Unauthorized' });
            const organizations = await OrganizationService.getAllForAdmin(req.user._id.toString());
            res.json({ organizations });
        } catch (error: any) {
            console.error('Get All Organizations Error:', error);
            res.status(500).json({ error: error.message || 'Failed to fetch organizations' });
        }
    }

    /**
     * Get Organization Details (Protected)
     */
    static async getById(req: AuthRequest, res: Response) {
        try {
            if (!req.user) return res.status(401).json({ error: 'Unauthorized' });

            const orgId = req.params.id;
            const org = await OrganizationAccount.findById(orgId);
            if (!org) throw new Error('Organization not found');

            // Security check: Only the admin assigned can see it (or expand with role logic)
            if (org._id.toString() !== req.user._id.toString()) {
                return res.status(403).json({ error: 'Access Denied' });
            }

            // Fetch linked workspaces
            const workspaces = await ProjectService.getProjectsByOrgId(org.org_id);

            res.json({ organization: org, workspaces });
        } catch (error: any) {
            console.error('Get Organization Error:', error);
            const status = error.message === 'Organization not found' ? 404 : 500;
            res.status(status).json({ error: error.message || 'Failed to fetch organization' });
        }
    }
}
