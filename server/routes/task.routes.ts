import express from 'express';
import { AITaskGeneratorService } from '../services/ai-task-generator.service.js';
import { Task } from '../models/Task.js';

const router = express.Router();

/**
 * Generate AI-powered tasks for a workspace
 * POST /api/tasks/generate
 */
router.post('/generate', async (req, res) => {
    try {
        const { workspaceId } = req.body;

        if (!workspaceId) {
            return res.status(400).json({ error: 'Workspace ID is required' });
        }

        console.log(`[API] Generating tasks for workspace: ${workspaceId}`);

        // Generate tasks using AI service
        const generatedTasks = await AITaskGeneratorService.generateTasks(workspaceId);

        res.json({
            success: true,
            tasks: generatedTasks,
            count: generatedTasks.length,
            message: `Generated ${generatedTasks.length} AI-powered tasks`
        });

    } catch (error: any) {
        console.error('[API] Task generation error:', error);
        res.status(500).json({
            error: 'Failed to generate tasks',
            message: error.message
        });
    }
});

/**
 * Confirm and save generated tasks
 * POST /api/tasks/confirm
 */
router.post('/confirm', async (req, res) => {
    try {
        const { workspaceId, tasks } = req.body;

        if (!workspaceId || !tasks) {
            return res.status(400).json({ error: 'Workspace ID and tasks are required' });
        }

        console.log(`[API] Confirming ${tasks.length} tasks for workspace: ${workspaceId}`);

        // Save tasks to database
        const savedTasks = await AITaskGeneratorService.saveTasks(workspaceId, tasks);

        res.json({
            success: true,
            tasks: savedTasks,
            count: savedTasks.length,
            message: `Successfully saved ${savedTasks.length} tasks`
        });

    } catch (error: any) {
        console.error('[API] Task confirmation error:', error);
        res.status(500).json({
            error: 'Failed to save tasks',
            message: error.message
        });
    }
});

/**
 * Get all tasks for a workspace
 * GET /api/tasks/:workspaceId
 */
router.get('/:workspaceId', async (req, res) => {
    try {
        const { workspaceId } = req.params;

        const tasks = await Task.find({ workspace_id: workspaceId })
            .sort({ priority: 1, created_at: -1 });

        res.json({
            success: true,
            tasks,
            count: tasks.length
        });

    } catch (error: any) {
        console.error('[API] Get tasks error:', error);
        res.status(500).json({
            error: 'Failed to fetch tasks',
            message: error.message
        });
    }
});

/**
 * Update task status
 * PATCH /api/tasks/:taskId
 */
router.patch('/:taskId', async (req, res) => {
    try {
        const { taskId } = req.params;
        const updates = req.body;

        const task = await Task.findOneAndUpdate(
            { task_id: taskId },
            { $set: updates },
            { new: true }
        );

        if (!task) {
            return res.status(404).json({ error: 'Task not found' });
        }

        res.json({
            success: true,
            task
        });

    } catch (error: any) {
        console.error('[API] Update task error:', error);
        res.status(500).json({
            error: 'Failed to update task',
            message: error.message
        });
    }
});

export default router;
