/**
 * Type definitions for Agentic System
 */

// Mission Types
export interface IMission {
    _id: string;
    mission_id: string;
    workspaceId: string;
    title: string;
    description: string;
    requirements: IMissionRequirement[];
    tech_stack: string[];
    business_goal?: string;
    status: 'draft' | 'proposed' | 'approved' | 'in_progress' | 'completed' | 'archived';
    approval_status: 'pending' | 'approved' | 'rejected' | 'in_review';
    ai_analysis?: IMissionAnalysis;
    assigned_members: string[];
    assigned_team_lead?: string;
    deliverables?: IMissionDeliverable[];
    start_date?: Date;
    end_date?: Date;
    estimated_duration_hours?: number;
    created_by: string;
    created_at: Date;
    updated_at: Date;
    project_channel_id?: string;
}

export interface IMissionRequirement {
    requirement_id: string;
    description: string;
    priority: 'high' | 'medium' | 'low';
    techStack?: string[];
}

export interface IMissionDeliverable {
    deliverable_id: string;
    name: string;
    description: string;
    estimated_hours: number;
    acceptance_criteria: string[];
    order: number;
}

export interface IMissionAnalysis {
    suggested_tasks: IGeneratedTask[];
    team_composition: ITeamMember[];
    timeline_estimate: number;
    risk_assessment: string;
    confidence_score: number;
    analysis_metadata?: Record<string, any>;
}

// Task Types
export interface IGeneratedTask {
    id?: string;
    title: string;
    description: string;
    estimated_hours: number;
    assignee_id?: string;
    assignee_name?: string;
    priority: string;
    subtasks?: string[];
    dependencies?: string[];
    acceptance_criteria?: string[];
}

// Team Types
export interface ITeamMember {
    id: string;
    name: string;
    email: string;
    role: string;
    skills: string[];
    expertise: string[];
    current_load: number;
    availability: number;
}

export interface ITeamAssignment {
    team_lead: ITeamMember;
    team_members: ITeamMember[];
    skill_gaps: string[];
    recommendations: string;
}

// Chat Types
export interface IConversation {
    _id: string;
    participants: IChatUser[];
    scope: 'GLOBAL_DM' | 'ORG_INTERNAL' | 'PROJECT_TEAM' | 'CROSS_ORG_PARTNER';
    name?: string;
    description?: string;
    orgId: string;
    projectId?: string;
    lastMessage?: IChatMessage;
    createdAt: Date;
    updatedAt: Date;
    isPinned?: boolean;
    isGroup?: boolean;
    unreadCount?: number;
}

export interface IChatUser {
    _id: string;
    full_name: string;
    email: string;
    avatar?: string;
    status: 'online' | 'offline' | 'typing';
    role?: string;
}

export interface IChatMessage {
    _id: string;
    conversationId: string;
    senderId: string;
    sender?: IChatUser;
    content: string;
    reactions?: Record<string, string[]>;
    attachments?: IChatAttachment[];
    createdAt: Date;
    updatedAt?: Date;
    isEdited?: boolean;
}

export interface IChatAttachment {
    id: string;
    name: string;
    type: string;
    size: number;
    url: string;
}

// Notification Types
export type NotificationType = 
    | 'task_assigned' 
    | 'mission_created' 
    | 'channel_created' 
    | 'message_mention' 
    | 'task_completed';

export interface INotification {
    _id?: string;
    userId: string;
    type: NotificationType;
    title: string;
    message: string;
    relatedId?: string;
    relatedType?: string;
    read: boolean;
    createdAt: Date;
    actionUrl?: string;
}

// AI Analysis Request/Response Types
export interface IMissionAnalysisRequest {
    mission_id?: string;
    workspace_id: string;
    creator_id: string;
    title: string;
    description: string;
    requirements: IMissionRequirement[];
    tech_stack: string[];
    business_goal?: string;
    employees: ITeamMember[];
}

export interface IMissionAnalysisResponse {
    success: boolean;
    mission_id?: string;
    proposal?: IMissionProposal;
    error?: string;
}

export interface IMissionProposal {
    mission_id: string;
    mission_analysis: {
        deliverables: any[];
        required_skills: string[];
        timeline_estimate_hours: number;
        risks: string[];
        team_recommendation: string;
        confidence_score?: number;
    };
    team_assignment: ITeamAssignment;
    generated_tasks: IGeneratedTask[];
}

// API Response Types
export interface IApiResponse<T = any> {
    success: boolean;
    data?: T;
    error?: string;
    message?: string;
}

export interface IMissionListResponse {
    success: boolean;
    missions: IMission[];
    count: number;
}

export interface IConversationListResponse {
    success: boolean;
    conversations: IConversation[];
    count: number;
}

export interface IChatMessageListResponse {
    success: boolean;
    messages: IChatMessage[];
    totalMessages: number;
    pagination: {
        limit: number;
        skip: number;
    };
}

// Context Types
export interface IAgenticSystemContext {
    missions: IMission[];
    conversations: IConversation[];
    notifications: INotification[];
    selectedMission: IMission | null;
    selectedConversation: IConversation | null;
    unreadNotifications: number;
    loading: boolean;
    error: string | null;
}

// Props Types
export interface IMissionCreationDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    workspaceId?: string;
}

export interface IMissionProposalDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    proposal: IMissionProposal | null;
    missionTitle: string;
    onApprove: (selectedTeam: string[], modifiedTasks: IGeneratedTask[]) => void;
    onReject: () => void;
    loading?: boolean;
}

export interface IAdvancedChatProps {
    workspaceId: string;
    userId: string;
}
