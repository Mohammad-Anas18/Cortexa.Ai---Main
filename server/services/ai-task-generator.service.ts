import { Workspace } from '../models/Workspace.js';
import { ProjectMember } from '../models/ProjectMember.js';
import { Task } from '../models/Task.js';
import crypto from 'crypto';

interface GeneratedTask {
    title: string;
    description: string;
    assigned_to: string;
    assignee_name: string;
    assignee_role: string;
    assignee_email?: string;
    priority: 'P0' | 'P1' | 'P2' | 'P3';
    estimated_hours: number;
    category: string;
    tags: string[];
    subtasks: Array<{
        title: string;
        description: string;
        estimated_hours: number;
        order: number;
    }>;
    ai_rationale: string;
    ai_confidence: number;
}

export class AITaskGeneratorService {

    /**
     * Generate AI-powered task assignments for a workspace
     * Currently uses intelligent mock data, ready for AI API integration
     */
    static async generateTasks(workspaceId: string): Promise<GeneratedTask[]> {
        console.log(`[AI_TASK_GEN] Generating tasks for workspace: ${workspaceId}`);

        // Fetch workspace data
        const workspace = await Workspace.findOne({ workspace_id: workspaceId });
        if (!workspace) throw new Error('Workspace not found');

        // Fetch team members
        const members = await ProjectMember.find({ workspace_id: workspaceId });

        console.log(`[AI_TASK_GEN] Workspace: ${workspace.project_name}`);
        console.log(`[AI_TASK_GEN] Tech Stack: ${workspace.tech_stack?.join(', ') || 'None'}`);
        console.log(`[AI_TASK_GEN] Team Size: ${members.length}`);
        console.log(`[AI_TASK_GEN] Objectives: ${workspace.objectives?.substring(0, 100)}...`);

        // Generate tasks based on workspace data
        const tasks = this.generateMockTasks(workspace, members);

        console.log(`[AI_TASK_GEN] ✅ Generated ${tasks.length} tasks`);
        return tasks;
    }

    /**
     * Intelligent mock task generation
     * This simulates AI analysis and will be replaced with actual AI API
     */
    private static generateMockTasks(workspace: any, members: any[]): GeneratedTask[] {
        const tasks: GeneratedTask[] = [];
        const techStack = workspace.tech_stack || [];
        const hasBackend = techStack.some((t: string) =>
            ['Node.js', 'Python', 'PostgreSQL', 'MongoDB'].includes(t)
        );
        const hasFrontend = techStack.some((t: string) =>
            ['React', 'Next.js', 'TypeScript', 'TailwindCSS'].includes(t)
        );
        const hasDevOps = techStack.some((t: string) =>
            ['Docker', 'Kubernetes', 'AWS'].includes(t)
        );

        // Helper function to get assignee name from member
        const getAssigneeName = (member: any, fallbackRole: string) => {
            if (!member) return fallbackRole;
            if (member.email) {
                // Extract username from email (part before @)
                const username = member.email.includes('@')
                    ? member.email.split('@')[0]
                    : member.email;
                return username;
            }
            return member.name || fallbackRole;
        };

        // Task 1: Project Setup (Always needed)
        tasks.push({
            title: "Initialize Project Infrastructure",
            description: `Set up the foundational infrastructure for ${workspace.project_name}. This includes repository setup, development environment configuration, and initial project scaffolding.`,
            assigned_to: members[0]?.member_id || 'unassigned',
            assignee_name: getAssigneeName(members[0], 'Team Lead'),
            assignee_role: members[0]?.role || 'Lead Developer',
            assignee_email: members[0]?.email,
            priority: 'P0',
            estimated_hours: 8,
            category: 'setup',
            tags: ['infrastructure', 'setup', 'critical'],
            subtasks: [
                {
                    title: "Initialize Git repository and branching strategy",
                    description: "Set up main, develop, and feature branch structure",
                    estimated_hours: 1,
                    order: 1
                },
                {
                    title: "Configure development environment",
                    description: "Setup local development tools and dependencies",
                    estimated_hours: 3,
                    order: 2
                },
                {
                    title: "Create project documentation structure",
                    description: "Initialize README, CONTRIBUTING, and wiki",
                    estimated_hours: 2,
                    order: 3
                },
                {
                    title: "Setup CI/CD pipeline basics",
                    description: "Configure automated testing and deployment",
                    estimated_hours: 2,
                    order: 4
                }
            ],
            ai_rationale: "Assigned to most experienced team member as this requires architectural decisions",
            ai_confidence: 95
        });

        // Task 2: Backend Development (if backend tech detected)
        if (hasBackend && members.length > 1) {
            tasks.push({
                title: "Design and Implement Database Schema",
                description: `Create the database architecture for ${workspace.project_name}. Design entities, relationships, and implement migrations.`,
                assigned_to: members[1]?.member_id || members[0]?.member_id,
                assignee_name: getAssigneeName(members[1] || members[0], 'Backend Developer'),
                assignee_role: members[1]?.role || 'Backend Developer',
                assignee_email: members[1]?.email,
                priority: 'P0',
                estimated_hours: 16,
                category: 'backend',
                tags: ['database', 'backend', 'architecture'],
                subtasks: [
                    {
                        title: "Design entity-relationship diagram",
                        description: "Map out all entities and their relationships",
                        estimated_hours: 4,
                        order: 1
                    },
                    {
                        title: "Create database migration scripts",
                        description: "Write migrations for all tables/collections",
                        estimated_hours: 6,
                        order: 2
                    },
                    {
                        title: "Implement data models",
                        description: "Create ORM/ODM models with validation",
                        estimated_hours: 4,
                        order: 3
                    },
                    {
                        title: "Setup database indexes and optimization",
                        description: "Add indexes for performance",
                        estimated_hours: 2,
                        order: 4
                    }
                ],
                ai_rationale: "Assigned based on backend technology expertise",
                ai_confidence: 88
            });

            tasks.push({
                title: "Build Core API Endpoints",
                description: "Develop RESTful API endpoints for core functionality with authentication and authorization.",
                assigned_to: members[1]?.member_id || members[0]?.member_id,
                assignee_name: getAssigneeName(members[1] || members[0], 'Backend Developer'),
                assignee_role: members[1]?.role || 'Backend Developer',
                assignee_email: members[1]?.email,
                priority: 'P1',
                estimated_hours: 24,
                category: 'backend',
                tags: ['api', 'backend', 'authentication'],
                subtasks: [
                    {
                        title: "Implement authentication system",
                        description: "JWT-based auth with refresh tokens",
                        estimated_hours: 8,
                        order: 1
                    },
                    {
                        title: "Create user management endpoints",
                        description: "CRUD operations for user accounts",
                        estimated_hours: 6,
                        order: 2
                    },
                    {
                        title: "Build core business logic APIs",
                        description: "Main feature endpoints",
                        estimated_hours: 8,
                        order: 3
                    },
                    {
                        title: "Add API documentation",
                        description: "Swagger/OpenAPI documentation",
                        estimated_hours: 2,
                        order: 4
                    }
                ],
                ai_rationale: "Critical backend functionality requiring API expertise",
                ai_confidence: 90
            });
        }

        // Task 3: Frontend Development (if frontend tech detected)
        if (hasFrontend && members.length > 2) {
            tasks.push({
                title: "Design and Implement UI Components",
                description: "Create reusable UI component library with consistent design system.",
                assigned_to: members[2]?.member_id || members[0]?.member_id,
                assignee_name: getAssigneeName(members[2] || members[0], 'Frontend Developer'),
                assignee_role: members[2]?.role || 'Frontend Developer',
                assignee_email: members[2]?.email,
                priority: 'P1',
                estimated_hours: 20,
                category: 'frontend',
                tags: ['ui', 'frontend', 'design-system'],
                subtasks: [
                    {
                        title: "Setup design system tokens",
                        description: "Colors, typography, spacing variables",
                        estimated_hours: 3,
                        order: 1
                    },
                    {
                        title: "Build core UI components",
                        description: "Buttons, inputs, cards, modals",
                        estimated_hours: 10,
                        order: 2
                    },
                    {
                        title: "Implement responsive layouts",
                        description: "Mobile-first responsive design",
                        estimated_hours: 5,
                        order: 3
                    },
                    {
                        title: "Create component documentation",
                        description: "Storybook or similar",
                        estimated_hours: 2,
                        order: 4
                    }
                ],
                ai_rationale: "Assigned to frontend specialist for UI consistency",
                ai_confidence: 92
            });
        }

        // Task 4: DevOps (if DevOps tech detected)
        if (hasDevOps && members.length > 3) {
            tasks.push({
                title: "Setup Deployment Pipeline and Infrastructure",
                description: "Configure cloud infrastructure, containerization, and automated deployment.",
                assigned_to: members[3]?.member_id || members[0]?.member_id,
                assignee_name: getAssigneeName(members[3] || members[0], 'DevOps Engineer'),
                assignee_role: members[3]?.role || 'DevOps Engineer',
                assignee_email: members[3]?.email,
                priority: 'P1',
                estimated_hours: 16,
                category: 'devops',
                tags: ['devops', 'infrastructure', 'deployment'],
                subtasks: [
                    {
                        title: "Containerize application",
                        description: "Create Docker images and docker-compose",
                        estimated_hours: 4,
                        order: 1
                    },
                    {
                        title: "Setup cloud infrastructure",
                        description: "Configure AWS/GCP resources",
                        estimated_hours: 6,
                        order: 2
                    },
                    {
                        title: "Implement CI/CD pipeline",
                        description: "Automated testing and deployment",
                        estimated_hours: 4,
                        order: 3
                    },
                    {
                        title: "Configure monitoring and logging",
                        description: "Setup observability tools",
                        estimated_hours: 2,
                        order: 4
                    }
                ],
                ai_rationale: "DevOps expertise required for infrastructure setup",
                ai_confidence: 85
            });
        }

        // Task 5: Testing & QA
        tasks.push({
            title: "Implement Testing Strategy",
            description: "Set up comprehensive testing framework including unit, integration, and e2e tests.",
            assigned_to: members[Math.min(1, members.length - 1)]?.member_id || members[0]?.member_id,
            assignee_name: getAssigneeName(members[Math.min(1, members.length - 1)] || members[0], 'QA Engineer'),
            assignee_role: members[Math.min(1, members.length - 1)]?.role || 'QA Engineer',
            assignee_email: members[Math.min(1, members.length - 1)]?.email,
            priority: 'P2',
            estimated_hours: 12,
            category: 'testing',
            tags: ['testing', 'qa', 'quality'],
            subtasks: [
                {
                    title: "Setup testing framework",
                    description: "Configure Jest, Vitest, or similar",
                    estimated_hours: 2,
                    order: 1
                },
                {
                    title: "Write unit tests for core logic",
                    description: "Achieve 80%+ code coverage",
                    estimated_hours: 6,
                    order: 2
                },
                {
                    title: "Implement integration tests",
                    description: "Test API endpoints and data flow",
                    estimated_hours: 3,
                    order: 3
                },
                {
                    title: "Setup e2e testing",
                    description: "Playwright or Cypress tests",
                    estimated_hours: 1,
                    order: 4
                }
            ],
            ai_rationale: "Quality assurance critical for project success",
            ai_confidence: 87
        });

        return tasks;
    }

    /**
     * Save generated tasks to database
     */
    static async saveTasks(workspaceId: string, generatedTasks: GeneratedTask[]): Promise<any[]> {
        const workspace = await Workspace.findOne({ workspace_id: workspaceId });
        if (!workspace) throw new Error('Workspace not found');

        const savedTasks = [];

        for (const taskData of generatedTasks) {
            const task = new Task({
                task_id: crypto.randomUUID(),
                title: taskData.title,
                description: taskData.description,
                workspaceId: workspace._id,
                workspace_id: workspaceId,
                assigned_to: taskData.assigned_to,
                assignee_name: taskData.assignee_name,
                assignee_role: taskData.assignee_role,
                assignee_email: taskData.assignee_email,
                status: 'todo',
                priority: taskData.priority,
                estimated_hours: taskData.estimated_hours,
                category: taskData.category,
                tags: taskData.tags,
                subtasks: taskData.subtasks.map((st, idx) => ({
                    subtask_id: crypto.randomUUID(),
                    title: st.title,
                    description: st.description,
                    status: 'pending',
                    estimated_hours: st.estimated_hours,
                    order: st.order
                })),
                created_by_type: 'ai',
                ai_rationale: taskData.ai_rationale,
                ai_confidence: taskData.ai_confidence,
                createdBy: workspace._id // Temporary, should be actual user
            });

            await task.save();
            savedTasks.push(task);
        }

        console.log(`[AI_TASK_GEN] ✅ Saved ${savedTasks.length} tasks to database`);
        return savedTasks;
    }
}
