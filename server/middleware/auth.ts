import { Request, Response, NextFunction } from 'express';
import { ParamsDictionary } from 'express-serve-static-core';
import { ParsedQs } from 'qs';
import jwt from 'jsonwebtoken';
import { OrganizationAccount, IOrganizationAccount } from '../models/OrganizationAccount.js';
import { ProjectMember, IProjectMember } from '../models/ProjectMember.js';
import { User, IUser } from '../models/User.js';

const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key-change-in-production';

export interface AuthRequest<
  P = ParamsDictionary,
  ResBody = any,
  ReqBody = any,
  ReqQuery = ParsedQs
> extends Request<P, ResBody, ReqBody, ReqQuery> {
  user?: IOrganizationAccount | IProjectMember | IUser;
  userId?: string;
  userType?: 'organization' | 'member' | 'individual';
}

export const authenticate = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const token = req.headers.authorization?.replace('Bearer ', '') ||
      req.cookies?.token;

    if (!token) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    const decoded = jwt.verify(token, JWT_SECRET) as { userId: string };

    // 1. Try Individual Identity (Standalone Users Table)
    const individual = await User.findById(decoded.userId).select('-password_hash');
    if (individual) {
      req.user = individual;
      req.userId = individual._id.toString();
      req.userType = 'individual';
      return next();
    }

    // 2. Try OrganizationAccount (Admin)
    const admin = await OrganizationAccount.findById(decoded.userId).select('-password_hash');
    if (admin) {
      req.user = admin;
      req.userId = admin._id.toString();
      req.userType = 'organization';
      return next();
    }

    // 3. Try ProjectMember (Crew)
    const member = await ProjectMember.findById(decoded.userId).select('-password_hash');
    if (member) {
      req.user = member;
      req.userId = member._id.toString();
      req.userType = 'member';
      return next();
    }

    return res.status(401).json({ error: 'Identity context not found' });
  } catch (error) {
    return res.status(401).json({ error: 'Invalid token' });
  }
};

export const generateToken = (userId: string): string => {
  return jwt.sign({ userId }, JWT_SECRET, { expiresIn: '7d' });
};

