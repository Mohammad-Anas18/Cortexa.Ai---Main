import mongoose, { Schema, Document } from 'mongoose';
import { v4 as uuidv4 } from 'uuid';
import crypto from 'crypto';

export interface IProjectMember extends Document {
    member_id: string;
    workspace_id: string; // Internal workspace_id UUID from Workspace
    workspace_ref: mongoose.Types.ObjectId; // MongoDB reference to Workspace for population
    email: string;
    password_hash: string;
    role: string;
    skills_matrix: string[];
    squad_name: string;
    settings: any;
    created_at: Date;
    updated_at: Date;
}

const ProjectMemberSchema = new Schema<IProjectMember>(
    {
        member_id: {
            type: String,
            default: () => uuidv4(),
            unique: true,
            required: true
        },
        workspace_id: { type: String, required: true },
        workspace_ref: { type: Schema.Types.ObjectId, ref: 'Workspace', required: true },
        email: {
            type: String,
            required: true
        },
        password_hash: { type: String, required: true },
        role: { type: String, default: 'Specialist' },
        skills_matrix: [{ type: String }],
        squad_name: { type: String, default: 'Alpha Squad' },
        settings: { type: Schema.Types.Mixed, default: {} }
    },
    {
        timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' },
        collection: 'project_members'
    }
);

// Indexing for performance and logical uniqueness
ProjectMemberSchema.index({ workspace_id: 1, email: 1 }, { unique: true });
ProjectMemberSchema.index({ workspace_id: 1 });

export const ProjectMember = mongoose.model<IProjectMember>('ProjectMember', ProjectMemberSchema);
