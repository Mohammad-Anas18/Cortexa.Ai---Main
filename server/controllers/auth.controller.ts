import { Request, Response } from 'express';
import { AuthService } from '../services/auth.service.js';
import { AuthRequest } from '../middleware/auth.js';

export class AuthController {
    static async register(req: Request, res: Response) {
        try {
            console.log(`[AUTH] Register request received for: ${req.body.email}`);
            // Use registerUser as the primary entry point for 'Initialize Account' (Identity Layer)
            const result = await AuthService.registerUser(req.body);
            console.log(`[AUTH] ✅ Registration successful for: ${req.body.email}`);
            res.status(201).json(result);
        } catch (error: any) {
            console.error('Register error:', error);
            const status = error.message.includes('already initialized') ? 400 : 500;
            res.status(status).json({ error: error.message || 'Registration failed' });
        }
    }

    static async login(req: Request, res: Response) {
        try {
            // Check if it's an admin login attempt by checking payload or email pattern 
            // but the most reliable way is letting the service decide or handling separately.
            // Since this is a unified legacy route, we try Admin first, then Member, then Legacy.

            let result;
            try {
                result = await AuthService.adminLogin(req.body);
            } catch (e) {
                try {
                    result = await AuthService.memberLogin(req.body);
                } catch (e2) {
                    try {
                        result = await AuthService.login(req.body);
                    } catch (e3) {
                        result = await AuthService.inviteLogin(req.body);
                    }
                }
            }
            res.json(result);
        } catch (error: any) {
            console.error('Login error:', error);
            const status = error.message === 'Invalid credentials' ? 401 : 500;
            res.status(status).json({ error: error.message || 'Login failed' });
        }
    }

    static async getMe(req: AuthRequest, res: Response) {
        try {
            if (!req.user) return res.status(401).json({ error: 'Unauthorized' });

            const result = await AuthService.getCurrentUser(req.user._id.toString());
            res.json({ user: result });
        } catch (error: any) {
            console.error('Get me error:', error);
            res.status(500).json({ error: error.message || 'Failed to get user' });
        }
    }
}
