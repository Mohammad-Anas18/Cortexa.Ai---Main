import mongoose, { Schema, Document } from 'mongoose';
import { v4 as uuidv4 } from 'uuid';
import crypto from 'crypto';

export interface IWorkspace extends Document {
    workspace_id: string;

    ownerType: 'USER' | 'ORG';
    ownerUserId?: string; // If ownerType is USER
    ownerOrgId?: string;  // If ownerType is ORG

    // Deprecated/Back-compat
    org_id?: string;
    org_ref?: mongoose.Types.ObjectId;

    project_name: string;
    industry: string;
    size: string;
    objectives: string;
    tech_stack: string[];
    risk_vectors: string[];
    ai_mode: 'assist' | 'semi' | 'auto';
    team_topology: 'single' | 'multi';
    timeline: {
        start: string;
        end: string;
        duration: string;
    };
    squads: Array<{ name: string; targetDate?: string }>;
    tools: Map<string, boolean>;
    settings: any;
    created_at: Date;
    updated_at: Date;
}

const WorkspaceSchema = new Schema<IWorkspace>(
    {
        workspace_id: {
            type: String,
            default: () => crypto.randomUUID(),
            unique: true,
            required: true
        },
        // Owner Type: Who owns this workspace?
        ownerType: {
            type: String,
            enum: ['USER', 'ORG'],
            required: true
        },
        // If ownerType === 'USER'
        ownerUserId: { type: String, required: false }, // Internal user_id UUID

        // If ownerType === 'ORG'
        ownerOrgId: { type: String, required: false },  // Internal org_id UUID

        // Deprecated/Legacy fields (kept for backward compatibility, but made optional)
        org_id: { type: String, required: false },
        org_ref: { type: Schema.Types.ObjectId, ref: 'OrganizationAccount', required: false },

        project_name: { type: String, required: true },
        industry: { type: String },
        size: { type: String },
        objectives: { type: String },
        tech_stack: [{ type: String }],
        risk_vectors: [{ type: String }],
        ai_mode: {
            type: String,
            enum: ['assist', 'semi', 'auto'],
            default: 'assist'
        },
        team_topology: {
            type: String,
            enum: ['single', 'multi'],
            default: 'single'
        },
        timeline: {
            start: String,
            end: String,
            duration: String
        },
        squads: [{
            name: String,
            targetDate: String
        }],
        tools: {
            type: Map,
            of: Boolean,
            default: {}
        },
        settings: { type: Schema.Types.Mixed, default: {} }
    },
    {
        timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' },
        collection: 'workspaces',
        toJSON: {
            transform: (doc, ret: any) => {
                ret.name = ret.project_name; // Alias for frontend compatibility
                return ret;
            }
        },
        toObject: {
            transform: (doc, ret: any) => {
                ret.name = ret.project_name; // Alias for frontend compatibility
                return ret;
            }
        }
    }
);

// Indexing for performance
WorkspaceSchema.index({ org_id: 1 });
WorkspaceSchema.index({ ownerUserId: 1 });
WorkspaceSchema.index({ ownerOrgId: 1 });

export const Workspace = mongoose.model<IWorkspace>('Workspace', WorkspaceSchema);
