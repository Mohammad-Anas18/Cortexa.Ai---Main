/**
 * Real-time Socket Handlers for Agents IDE
 * Manages WebSocket connections for collaborative editing
 */

import io from 'socket.io';
import { Router, Request, Response } from 'express';
import { Project } from '../models/Project';
import { User } from '../models/User';

let io_instance: io.Server;

// Set the io instance (call this from main server.ts)
export function setSocketInstance(ioInstance: io.Server) {
  io_instance = ioInstance;
}

// Track active users per project
const activeUsers = new Map<string, Set<string>>();
const userSockets = new Map<string, string>();

/**
 * Register socket handlers for Agents IDE
 */
export function registerAgentIDESocketHandlers(socket: any) {
  const userId = socket.handshake.auth.userId;
  const userName = socket.handshake.auth.userName;

  // User joins a project workspace
  socket.on('agent_ide:user_active', (data: { projectId: string; userId: string; userName: string }) => {
    socket.join(`project:${data.projectId}`);
    userSockets.set(userId, socket.id);

    if (!activeUsers.has(data.projectId)) {
      activeUsers.set(data.projectId, new Set());
    }
    activeUsers.get(data.projectId)!.add(userId);

    // Notify others that a user joined
    io_instance.to(`project:${data.projectId}`).emit('agent_ide:user_joined', {
      userId: data.userId,
      userName: data.userName,
      activeUsers: Array.from(activeUsers.get(data.projectId) || []),
    });
  });

  // File change from user
  socket.on('agent_ide:file_change', async (data: any) => {
    // Broadcast to other users in the same project
    socket.to(`project:${data.projectId}`).emit('agent_ide:file_change', {
      fileId: data.fileId,
      projectId: data.projectId,
      userId: data.userId,
      userName: data.userName,
      content: data.content,
      timestamp: data.timestamp,
    });

    // Save file change to database (optional)
    try {
      const project = await Project.findById(data.projectId);
      if (project) {
        // Update file in project
        const fileIndex = project.files?.findIndex((f: any) => f.id === data.fileId);
        if (fileIndex !== undefined && fileIndex >= 0) {
          project.files[fileIndex].lastModified = new Date();
          project.files[fileIndex].lastModifiedBy = userId;
          await project.save();
        }
      }
    } catch (error) {
      console.error('Error saving file change:', error);
    }
  });

  // Agent activity
  socket.on('agent_ide:activity', (data: any) => {
    io_instance.to(`project:${data.projectId}`).emit('agent_ide:activity', {
      projectId: data.projectId,
      agentId: data.agentId,
      action: data.action,
      details: data.details,
      timestamp: data.timestamp,
    });
  });

  // User leaves project
  socket.on('disconnect', () => {
    // Remove user from all projects
    for (const [projectId, users] of activeUsers.entries()) {
      if (users.has(userId)) {
        users.delete(userId);
        
        // Notify others
        io_instance.to(`project:${projectId}`).emit('agent_ide:user_left', {
          userId,
          activeUsers: Array.from(users),
        });
      }
    }
    userSockets.delete(userId);
  });
}

/**
 * Get active users for a project
 */
export async function getProjectActiveUsers(projectId: string) {
  return Array.from(activeUsers.get(projectId) || []);
}

/**
 * Emit agent execution event to project users
 */
export function emitAgentExecution(projectId: string, data: any) {
  io_instance.to(`project:${projectId}`).emit('agent_ide:execution', data);
}

/**
 * Emit agent terminal output
 */
export function emitTerminalOutput(projectId: string, output: string) {
  io_instance.to(`project:${projectId}`).emit('agent_ide:terminal', {
    output,
    timestamp: new Date(),
  });
}

/**
 * REST API Routes for Agent IDE
 */
export const agentIDERouter = Router();

// Get project file tree
agentIDERouter.get('/projects/:projectId/tree', async (req: Request, res: Response) => {
  try {
    const project = await Project.findById(req.params.projectId);
    if (!project) {
      return res.status(404).json({ error: 'Project not found' });
    }

    res.json({
      id: project._id,
      name: project.name,
      files: project.files || [],
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch project tree' });
  }
});

// Get file content
agentIDERouter.get('/projects/:projectId/files/:fileId', async (req: Request, res: Response) => {
  try {
    const project = await Project.findById(req.params.projectId);
    if (!project) {
      return res.status(404).json({ error: 'Project not found' });
    }

    const file = project.files?.find((f: any) => f.id === req.params.fileId);
    if (!file) {
      return res.status(404).json({ error: 'File not found' });
    }

    res.json(file);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch file' });
  }
});

// Update file content
agentIDERouter.put('/projects/:projectId/files/:fileId', async (req: Request, res: Response) => {
  try {
    const { content } = req.body;
    const project = await Project.findById(req.params.projectId);
    if (!project) {
      return res.status(404).json({ error: 'Project not found' });
    }

    const fileIndex = project.files?.findIndex((f: any) => f.id === req.params.fileId);
    if (fileIndex === undefined || fileIndex < 0) {
      return res.status(404).json({ error: 'File not found' });
    }

    project.files[fileIndex].content = content;
    project.files[fileIndex].lastModified = new Date();
    project.files[fileIndex].lastModifiedBy = req.user?._id;
    await project.save();

    // Emit to socket listeners
    const projectId = req.params.projectId;
    io_instance.to(`project:${projectId}`).emit('agent_ide:file_change', {
      fileId: req.params.fileId,
      projectId,
      userId: req.user?._id,
      userName: req.user?.name,
      content,
      timestamp: new Date(),
    });

    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: 'Failed to update file' });
  }
});

// Get active users for project
agentIDERouter.get('/projects/:projectId/active-users', async (req: Request, res: Response) => {
  try {
    const users = await getProjectActiveUsers(req.params.projectId);
    res.json({ activeUsers: users });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch active users' });
  }
});
