import { Router, Request, Response } from 'express';
import { Mission } from '../models/Mission.js';
import { Workspace } from '../models/Workspace.js';
import { User } from '../models/User.js';
import { Task } from '../models/Task.js';
import { Conversation } from '../models/Conversation.js';
import { Message } from '../models/Message.js';
import crypto from 'crypto';

const router = Router();

/**
 * Create a new mission
 * POST /api/missions
 */
router.post('/', async (req: Request, res: Response) => {
    try {
        const {
            workspaceId,
            title,
            description,
            requirements,
            tech_stack,
            business_goal,
            created_by
        } = req.body;

        if (!workspaceId || !title || !created_by) {
            return res.status(400).json({
                success: false,
                error: 'Missing required fields: workspaceId, title, created_by'
            });
        }

        const mission = new Mission({
            mission_id: crypto.randomUUID(),
            workspaceId,
            workspace_id: workspaceId,
            title,
            description,
            requirements: requirements || [],
            tech_stack: tech_stack || [],
            business_goal,
            status: 'draft',
            approval_status: 'pending',
            created_by,
            created_at: new Date(),
            updated_at: new Date()
        });

        await mission.save();

        res.json({
            success: true,
            mission: mission
        });
    } catch (error: any) {
        console.error('[API] Create mission error:', error);
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
});

/**
 * Get missions for a workspace
 * GET /api/missions/:workspaceId
 */
router.get('/:workspaceId', async (req: Request, res: Response) => {
    try {
        const { workspaceId } = req.params;
        const { status, approval_status } = req.query;

        const query: any = { workspaceId };
        if (status) query.status = status;
        if (approval_status) query.approval_status = approval_status;

        const missions = await Mission.find(query)
            .populate('created_by', 'full_name email')
            .populate('assigned_members', 'full_name email')
            .populate('assigned_team_lead', 'full_name email')
            .sort({ created_at: -1 });

        res.json({
            success: true,
            missions,
            count: missions.length
        });
    } catch (error: any) {
        console.error('[API] Get missions error:', error);
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
});

/**
 * Get a specific mission
 * GET /api/missions/:workspaceId/:missionId
 */
router.get('/:workspaceId/:missionId', async (req: Request, res: Response) => {
    try {
        const { workspaceId, missionId } = req.params;

        const mission = await Mission.findOne({
            mission_id: missionId,
            workspaceId
        })
            .populate('created_by')
            .populate('assigned_members')
            .populate('assigned_team_lead');

        if (!mission) {
            return res.status(404).json({
                success: false,
                error: 'Mission not found'
            });
        }

        res.json({
            success: true,
            mission
        });
    } catch (error: any) {
        console.error('[API] Get mission error:', error);
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
});

/**
 * Analyze mission and get AI proposal
 * POST /api/missions/:workspaceId/:missionId/analyze
 */
router.post('/:workspaceId/:missionId/analyze', async (req: Request, res: Response) => {
    try {
        const { workspaceId, missionId } = req.params;
        const { userId } = req.body;

        // Fetch mission
        const mission = await Mission.findOne({
            mission_id: missionId,
            workspaceId
        });

        if (!mission) {
            return res.status(404).json({
                success: false,
                error: 'Mission not found'
            });
        }

        // Fetch employees in workspace
        const workspace = await Workspace.findById(workspaceId).populate('members');
        const employees = workspace?.members?.map((member: any) => ({
            _id: member._id,
            id: member.user_id,
            full_name: member.full_name,
            email: member.email,
            role: member.role,
            expertise: member.expertise || [],
            skills_matrix: member.skills_matrix || [],
            current_load: 0,
            availability: 1.0
        })) || [];

        // Call AI Orchestrator
        const aiResponse = await fetch(
            `${process.env.AI_ORCHESTRATOR_URL || 'http://localhost:8000'}/ai/analyze_mission`,
            {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'X-API-Key': process.env.AI_SERVICE_API_KEY || ''
                },
                body: JSON.stringify({
                    mission_id: missionId,
                    workspace_id: workspaceId,
                    creator_id: userId,
                    title: mission.title,
                    description: mission.description,
                    requirements: mission.requirements,
                    tech_stack: mission.tech_stack,
                    business_goal: mission.business_goal,
                    employees
                })
            }
        );

        if (!aiResponse.ok) {
            throw new Error(`AI service error: ${aiResponse.statusText}`);
        }

        const aiResult = await aiResponse.json();

        if (aiResult.success && aiResult.proposal) {
            // Store analysis in mission
            mission.ai_analysis = aiResult.proposal;
            mission.approval_status = 'in_review';
            mission.status = 'proposed';
            await mission.save();
        }

        res.json({
            success: aiResult.success,
            proposal: aiResult.proposal,
            mission_id: missionId
        });
    } catch (error: any) {
        console.error('[API] Analyze mission error:', error);
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
});

/**
 * Approve mission and create resources
 * POST /api/missions/:workspaceId/:missionId/approve
 */
router.post('/:workspaceId/:missionId/approve', async (req: Request, res: Response) => {
    try {
        const { workspaceId, missionId } = req.params;
        const { userId, approve, modifications, selectedTeam } = req.body;

        const mission = await Mission.findOne({
            mission_id: missionId,
            workspaceId
        });

        if (!mission) {
            return res.status(404).json({
                success: false,
                error: 'Mission not found'
            });
        }

        if (!approve) {
            mission.approval_status = 'rejected';
            mission.status = 'archived';
            await mission.save();
            return res.json({
                success: true,
                mission
            });
        }

        // Approve mission
        mission.approval_status = 'approved';
        mission.status = 'in_progress';
        mission.assigned_members = selectedTeam?.map(id => id) || [];

        // Create project channel
        const channel = new Conversation({
            participants: selectedTeam || [],
            scope: 'PROJECT_TEAM',
            name: `${mission.title} - General`,
            projectId: undefined, // Link to mission
            orgId: workspaceId
        });
        await channel.save();
        mission.project_channel_id = channel._id.toString();

        // Create tasks from analysis
        const analysisData = mission.ai_analysis || {};
        const suggestedTasks = analysisData.suggested_tasks || [];

        for (const taskData of suggestedTasks) {
            const task = new Task({
                task_id: crypto.randomUUID(),
                title: taskData.title,
                description: taskData.description,
                workspaceId,
                workspace_id: workspaceId,
                assignedTo: taskData.assignee_id ? [taskData.assignee_id] : [],
                status: 'todo',
                priority: taskData.priority || 'P2',
                dueDate: taskData.due_date,
                estimated_hours: taskData.estimated_hours,
                createdBy: userId,
                created_at: new Date(),
                updated_at: new Date()
            });
            await task.save();
        }

        // Send notifications
        const notificationsMailed = selectedTeam?.length || 0;

        await mission.save();

        res.json({
            success: true,
            mission,
            channel_id: channel._id,
            notifications_sent: notificationsMailed,
            tasks_created: suggestedTasks.length
        });
    } catch (error: any) {
        console.error('[API] Approve mission error:', error);
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
});

/**
 * Update mission
 * PATCH /api/missions/:workspaceId/:missionId
 */
router.patch('/:workspaceId/:missionId', async (req: Request, res: Response) => {
    try {
        const { workspaceId, missionId } = req.params;
        const updates = req.body;

        const mission = await Mission.findOneAndUpdate(
            { mission_id: missionId, workspaceId },
            { $set: { ...updates, updated_at: new Date() } },
            { new: true }
        );

        if (!mission) {
            return res.status(404).json({
                success: false,
                error: 'Mission not found'
            });
        }

        res.json({
            success: true,
            mission
        });
    } catch (error: any) {
        console.error('[API] Update mission error:', error);
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
});

/**
 * Delete mission
 * DELETE /api/missions/:workspaceId/:missionId
 */
router.delete('/:workspaceId/:missionId', async (req: Request, res: Response) => {
    try {
        const { workspaceId, missionId } = req.params;

        const result = await Mission.findOneAndDelete({
            mission_id: missionId,
            workspaceId
        });

        if (!result) {
            return res.status(404).json({
                success: false,
                error: 'Mission not found'
            });
        }

        res.json({
            success: true,
            message: 'Mission deleted'
        });
    } catch (error: any) {
        console.error('[API] Delete mission error:', error);
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
});

export default router;
