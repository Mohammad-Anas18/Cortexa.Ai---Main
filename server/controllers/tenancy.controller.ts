import { Request, Response } from 'express';
import { TenancyService } from '../services/tenancy.service.js';
import { AuthRequest } from '../middleware/auth.js';

export class TenancyController {

    static async getOrganizationContext(req: AuthRequest, res: Response) {
        try {
            if (!req.user) return res.status(401).json({ error: 'Unauthorized' });

            const { orgId } = req.params;
            const context = await TenancyService.getOrganizationContext(orgId, req.user._id.toString());

            res.json({ success: true, context });
        } catch (error: any) {
            const status = error.message.includes('Denied') ? 403 :
                error.message.includes('not found') ? 404 : 500;
            res.status(status).json({ success: false, message: error.message });
        }
    }

    static async getProjectContext(req: AuthRequest, res: Response) {
        try {
            if (!req.user) return res.status(401).json({ error: 'Unauthorized' });

            const { projectId } = req.params;
            const context = await TenancyService.getProjectContext(projectId, req.user._id.toString());

            res.json({ success: true, context });
        } catch (error: any) {
            const status = error.message.includes('Denied') ? 403 :
                error.message.includes('not found') ? 404 : 500;
            res.status(status).json({ success: false, message: error.message });
        }
    }
}
