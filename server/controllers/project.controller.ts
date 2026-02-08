import { ProjectService } from '../services/project.service.js';
import { AuthService } from '../services/auth.service.js';
import { AuthRequest } from '../middleware/auth.js';
import { Request, Response } from 'express';

export class ProjectController {

    /**
     * Professional Workspace Initialization (Mission Logic)
     */
    static async create(req: AuthRequest, res: Response) {
        try {
            if (!req.user) return res.status(401).json({ error: 'Unauthorized' });

            const result = await ProjectService.createProject(req.user, req.body);

            res.status(201).json({
                message: 'Workspace Initialized',
                project: result.project,
                organization: result.organization
            });
        } catch (error: any) {
            console.error('Create workspace error:', error);
            const status = error.message === 'Organization not found' ? 404 :
                error.message.includes('Unauthorized') ? 403 :
                    (error.message.includes('required') || error.message.includes('Cannot set') || error.message.includes('Ambiguous ownership')) ? 400 : 500;
            res.status(status).json({ error: error.message || 'Failed to create workspace' });
        }
    }

    /**
     * Crew Member Login (Project_Members Domain)
     */
    static async login(req: Request, res: Response) {
        try {
            const result = await AuthService.memberLogin(req.body);
            res.json(result);
        } catch (error: any) {
            console.error('Project Member Login Error:', error);
            const status = error.message === 'Invalid credentials' ? 401 : 500;
            res.status(status).json({ error: error.message || 'Login failed' });
        }
    }

    /**
     * Get Public Workspace Info (No Auth)
     */
    static async getPublicInfo(req: Request, res: Response) {
        try {
            const { id } = req.params;
            const workspace = await ProjectService.getPublicWorkspaceInfo(id);
            res.json({ workspace });
        } catch (error: any) {
            console.error('Get public workspace info error:', error);
            const status = error.message === 'Workspace not found' ? 404 : 500;
            res.status(status).json({ error: error.message || 'Failed to fetch workspace info' });
        }
    }

    /**
     * Get Workspace Members (Crew Domain)
     */
    static async getMembers(req: AuthRequest, res: Response) {
        try {
            const { id } = req.params; // workspace_id UUID
            const result = await ProjectService.getProjectMembers(id, req.user);
            res.json(result);
        } catch (error: any) {
            console.error('Get workspace members error:', error);
            const status = error.message === 'Workspace not found' ? 404 : 500;
            res.status(status).json({ error: error.message || 'Failed to fetch members' });
        }
    }

    /**
     * Invite/Add Member to Workspace
     */
    static async addMember(req: AuthRequest, res: Response) {
        try {
            if (!req.user) return res.status(401).json({ error: 'Unauthorized' });

            const { id } = req.params; // workspace_id UUID
            const member = await ProjectService.addMember(req.user, id, req.body);

            res.status(201).json({
                message: 'Crew Member Assigned',
                member
            });
        } catch (error: any) {
            console.error('Add member error:', error);
            res.status(500).json({ error: error.message || 'Failed to add member' });
        }
    }

    /**
     * Get All Workspaces (Professional List)
     */
    static async list(req: AuthRequest, res: Response) {
        try {
            if (!req.user) return res.status(401).json({ error: 'Unauthorized' });

            const workspaces = await ProjectService.getAllForUser(req.user._id.toString());

            res.json({ workspaces });
        } catch (error: any) {
            console.error('List workspaces error:', error);
            res.status(500).json({ error: error.message || 'Failed to fetch workspaces' });
        }
    }
    /**
     * Remove Member from Workspace
     */
    static async removeMember(req: AuthRequest, res: Response) {
        try {
            if (!req.user) return res.status(401).json({ error: 'Unauthorized' });

            const { id, memberId } = req.params; // workspace_id, member_id (mongo _id)

            // Call Service
            await ProjectService.removeMember(req.user, id, memberId);

            res.json({ message: 'Member removed successfully' });
        } catch (error: any) {
            console.error('Remove member error:', error);
            const status = error.message === 'Workspace not found' || error.message === 'Member not found' ? 404 : 500;
            res.status(status).json({ error: error.message || 'Failed to remove member' });
        }
    }
}
