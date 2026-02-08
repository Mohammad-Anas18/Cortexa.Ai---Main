import { Request, Response } from 'express';
import { Task } from '../models/Task.js';
import mongoose from 'mongoose';
import { io } from '../index.js';

export class TaskController {
    static async list(req: Request, res: Response) {
        try {
            const { workspaceId } = req.params;
            const tasks = await Task.find({ workspaceId }).sort({ createdAt: -1 });
            res.json({ tasks });
        } catch (error: any) {
            res.status(500).json({ error: error.message });
        }
    }

    static async getMyTasks(req: Request, res: Response) {
        try {
            const { workspaceId } = req.params;
            const userId = (req as any).user?._id;

            if (!userId) {
                return res.status(401).json({ error: 'Unauthorized' });
            }

            // In a real system, we might filter by assignedTo. 
            // For now, return all tasks in the workspace to make the dashboard alive.
            const tasks = await Task.find({ workspaceId }).sort({ createdAt: -1 });
            res.json({ tasks });
        } catch (error: any) {
            res.status(500).json({ error: error.message });
        }
    }

    static async create(req: Request, res: Response) {
        try {
            const { workspaceId } = req.params;
            const userId = (req as any).user?._id;
            const { title, description, priority, status, assignedTo, dueDate, tags } = req.body;

            const task = await Task.create({
                title,
                description,
                priority,
                status,
                assignedTo,
                dueDate,
                tags,
                workspaceId,
                createdBy: userId
            });

            // Emit real-time update
            io.to(workspaceId).emit('task:created', { task });

            res.status(201).json({ task });
        } catch (error: any) {
            res.status(500).json({ error: error.message });
        }
    }

    static async update(req: Request, res: Response) {
        try {
            const { taskId } = req.params;
            const updates = req.body;

            const task = await Task.findByIdAndUpdate(taskId, updates, { new: true });

            if (!task) {
                return res.status(404).json({ error: 'Task not found' });
            }

            // Emit real-time update
            io.to(task.workspaceId.toString()).emit('task:updated', { task });

            res.json({ task });
        } catch (error: any) {
            res.status(500).json({ error: error.message });
        }
    }
}
