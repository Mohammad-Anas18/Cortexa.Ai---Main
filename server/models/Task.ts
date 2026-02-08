import mongoose, { Schema, Document } from 'mongoose';
import crypto from 'crypto';

export interface ISubtask {
    subtask_id: string;
    title: string;
    description: string;
    status: 'pending' | 'in_progress' | 'completed';
    estimated_hours: number;
    order: number;
    completed_at?: Date;
}

export interface ITask extends Document {
    task_id: string;
    title: string;
    description?: string;
    workspaceId: mongoose.Types.ObjectId;
    workspace_id?: string; // UUID string for compatibility

    // Assignment
    assignedTo?: mongoose.Types.ObjectId[];
    assigned_to?: string; // Primary assignee UUID
    assignee_name?: string;
    assignee_role?: string;
    assignee_email?: string;

    // Status & Priority
    status: 'todo' | 'in_progress' | 'done' | 'blocked';
    priority: 'P0' | 'P1' | 'P2' | 'P3';

    // Time tracking
    dueDate?: Date;
    estimated_hours?: number;
    actual_hours?: number;

    // Metadata
    createdBy: mongoose.Types.ObjectId;
    tags?: string[];
    category?: string;

    // Subtasks
    subtasks?: ISubtask[];

    // AI Metadata
    created_by_type?: 'ai' | 'manual';
    ai_rationale?: string;
    ai_confidence?: number;

    // Timestamps
    createdAt: Date;
    updatedAt: Date;
    started_at?: Date;
    completed_at?: Date;
}

const SubtaskSchema = new Schema<ISubtask>({
    subtask_id: {
        type: String,
        default: () => crypto.randomUUID(),
        required: true
    },
    title: { type: String, required: true },
    description: { type: String, default: '' },
    status: {
        type: String,
        enum: ['pending', 'in_progress', 'completed'],
        default: 'pending'
    },
    estimated_hours: { type: Number, default: 1 },
    order: { type: Number, required: true },
    completed_at: { type: Date }
}, { _id: false });

const TaskSchema: Schema = new Schema({
    task_id: {
        type: String,
        default: () => crypto.randomUUID(),
        unique: true
    },
    title: { type: String, required: true },
    description: { type: String },
    workspaceId: { type: Schema.Types.ObjectId, ref: 'Workspace', required: true },
    workspace_id: { type: String }, // UUID string

    // Assignment
    assignedTo: [{ type: Schema.Types.ObjectId, ref: 'User' }],
    assigned_to: { type: String }, // Primary assignee UUID
    assignee_name: { type: String },
    assignee_role: { type: String },
    assignee_email: { type: String },

    // Status & Priority
    status: {
        type: String,
        enum: ['todo', 'in_progress', 'done', 'blocked'],
        default: 'todo'
    },
    priority: {
        type: String,
        enum: ['P0', 'P1', 'P2', 'P3'],
        default: 'P2'
    },

    // Time tracking
    dueDate: { type: Date },
    estimated_hours: { type: Number },
    actual_hours: { type: Number },

    // Metadata
    createdBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    tags: [{ type: String }],
    category: { type: String },

    // Subtasks
    subtasks: [SubtaskSchema],

    // AI Metadata
    created_by_type: {
        type: String,
        enum: ['ai', 'manual'],
        default: 'manual'
    },
    ai_rationale: { type: String },
    ai_confidence: { type: Number, min: 0, max: 100 },

    // Tracking
    started_at: { type: Date },
    completed_at: { type: Date }
}, {
    timestamps: true
});

// Index for frequent lookups
TaskSchema.index({ workspaceId: 1 });
TaskSchema.index({ workspace_id: 1 });
TaskSchema.index({ assignedTo: 1 });
TaskSchema.index({ assigned_to: 1 });
TaskSchema.index({ status: 1 });
TaskSchema.index({ created_by_type: 1 });

export const Task = mongoose.model<ITask>('Task', TaskSchema);
