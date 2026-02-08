import express from 'express';
import { ProjectController } from '../controllers/project.controller.js';
import { TaskController } from '../controllers/task.controller.js';
import { InviteController } from '../controllers/invite.controller.js';
import { authenticate } from '../middleware/auth.js';

const router = express.Router();

/**
 * @route   POST /api/projects
 * @desc    Initialize a Professional Workspace (Mission Logic)
 * @access  Private
 */
router.post('/', authenticate, ProjectController.create);
router.get('/', authenticate, ProjectController.list);

// Public workspace info (Neural identifier lookup)
router.get('/:id/public', ProjectController.getPublicInfo);

// Get members for a workspace/project (Crew Domain)
router.get('/:id/members', authenticate, ProjectController.getMembers);

// Assign Member to Workspace
router.post('/:id/members', authenticate, ProjectController.addMember);
router.delete('/:id/members/:memberId', authenticate, ProjectController.removeMember);

// --- TASKS (Workspace Domain) ---
router.get('/:workspaceId/tasks', authenticate, TaskController.list);
router.get('/:workspaceId/tasks/my', authenticate, TaskController.getMyTasks);
router.post('/:workspaceId/tasks', authenticate, TaskController.create);
router.patch('/tasks/:taskId', authenticate, TaskController.update);

// --- INVITES (Workspace Domain) ---
router.post('/:workspaceId/invites/bulk', authenticate, InviteController.bulkInvite);
router.post('/:workspaceId/invites', authenticate, InviteController.createForWorkspace);
router.get('/:workspaceId/invites', authenticate, InviteController.listByWorkspace);

export default router;

