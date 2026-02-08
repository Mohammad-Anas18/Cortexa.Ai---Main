import express, { Request, Response } from 'express';
import { AuthController } from '../controllers/auth.controller.js';
import { authenticate } from '../middleware/auth.js';
import passport from 'passport';
import '../config/passport.js';
import { IUser } from '../models/User.js';
import { generateToken } from '../middleware/auth.js';

const router = express.Router();

// Register
router.post('/register', AuthController.register);

// Login (Legacy/Unified)
router.post('/login', AuthController.login);

// Professional Multi-Domain Login
import { OrganizationController } from '../controllers/organization.controller.js';
import { ProjectController } from '../controllers/project.controller.js';

router.post('/admin/login', OrganizationController.login);
router.post('/member/login', ProjectController.login);

// Get current user
router.get('/me', authenticate, AuthController.getMe);


// Helper to get allowed frontend URL
const getFrontendUrl = () => {
  const envUrl = process.env.FRONTEND_URL;
  if (!envUrl) return 'http://localhost:3000'; // Default to 3000 if not set

  const urls = envUrl.split(',');
  return urls[0].trim();
};

// Google Auth
router.get('/google', passport.authenticate('google', { scope: ['profile', 'email'] }));

router.get('/google/callback',
  passport.authenticate('google', { session: false }),
  async (req: Request, res: Response) => {
    const user = req.user as any;
    const token = generateToken(user._id.toString());
    const frontendUrl = getFrontendUrl();
    console.log(`Redirecting to frontend: ${frontendUrl}/oauth-callback`);
    res.redirect(`${frontendUrl}/oauth-callback?token=${token}`);
  }
);

// GitHub Auth
router.get('/github', passport.authenticate('github', { scope: ['user:email'] }));

router.get('/github/callback',
  passport.authenticate('github', { session: false }),
  async (req: Request, res: Response) => {
    const user = req.user as any;
    const token = generateToken(user._id.toString());
    const frontendUrl = getFrontendUrl();
    console.log(`Redirecting to frontend: ${frontendUrl}/oauth-callback`);
    res.redirect(`${frontendUrl}/oauth-callback?token=${token}`);
  }
);

export default router;
