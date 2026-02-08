import mongoose, { Schema, Document } from 'mongoose';
import crypto from 'crypto';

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

export interface IMission extends Document {
  mission_id: string;
  workspaceId: mongoose.Types.ObjectId;
  workspace_id?: string;
  title: string;
  description: string;
  
  // Requirements
  requirements: IMissionRequirement[];
  tech_stack: string[];
  business_goal: string;
  
  // Status
  status: 'draft' | 'proposed' | 'approved' | 'in_progress' | 'completed' | 'archived';
  approval_status: 'pending' | 'approved' | 'rejected' | 'in_review';
  
  // AI Analysis
  ai_analysis?: {
    suggested_tasks: any[];
    team_composition: any[];
    timeline_estimate: number;
    risk_assessment: string;
    confidence_score: number;
    analysis_metadata: Record<string, any>;
  };
  
  // Team Assignment
  assigned_members?: mongoose.Types.ObjectId[];
  assigned_team_lead?: mongoose.Types.ObjectId;
  
  // Deliverables
  deliverables?: IMissionDeliverable[];
  
  // Timeline
  start_date?: Date;
  end_date?: Date;
  estimated_duration_hours?: number;
  
  // Metadata
  created_by: mongoose.Types.ObjectId;
  created_at: Date;
  updated_at: Date;
  
  // Channel
  project_channel_id?: string; // Reference to chat channel
}

const MissionRequirementSchema = new Schema<IMissionRequirement>(
  {
    requirement_id: {
      type: String,
      default: () => crypto.randomUUID(),
    },
    description: { type: String, required: true },
    priority: {
      type: String,
      enum: ['high', 'medium', 'low'],
      default: 'medium'
    },
    techStack: [String]
  },
  { _id: false }
);

const MissionDeliverableSchema = new Schema<IMissionDeliverable>(
  {
    deliverable_id: {
      type: String,
      default: () => crypto.randomUUID(),
    },
    name: { type: String, required: true },
    description: { type: String },
    estimated_hours: { type: Number, default: 8 },
    acceptance_criteria: [String],
    order: { type: Number, required: true }
  },
  { _id: false }
);

const MissionSchema: Schema = new Schema(
  {
    mission_id: {
      type: String,
      default: () => crypto.randomUUID(),
      unique: true
    },
    workspaceId: { type: Schema.Types.ObjectId, ref: 'Workspace', required: true },
    workspace_id: { type: String },
    title: { type: String, required: true },
    description: { type: String, required: true },
    
    // Requirements
    requirements: [MissionRequirementSchema],
    tech_stack: [String],
    business_goal: { type: String },
    
    // Status
    status: {
      type: String,
      enum: ['draft', 'proposed', 'approved', 'in_progress', 'completed', 'archived'],
      default: 'draft'
    },
    approval_status: {
      type: String,
      enum: ['pending', 'approved', 'rejected', 'in_review'],
      default: 'pending'
    },
    
    // AI Analysis
    ai_analysis: {
      suggested_tasks: [Schema.Types.Mixed],
      team_composition: [Schema.Types.Mixed],
      timeline_estimate: Number,
      risk_assessment: String,
      confidence_score: Number,
      analysis_metadata: Schema.Types.Mixed
    },
    
    // Team Assignment
    assigned_members: [{ type: Schema.Types.ObjectId, ref: 'User' }],
    assigned_team_lead: { type: Schema.Types.ObjectId, ref: 'User' },
    
    // Deliverables
    deliverables: [MissionDeliverableSchema],
    
    // Timeline
    start_date: Date,
    end_date: Date,
    estimated_duration_hours: Number,
    
    // Metadata
    created_by: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    
    // Channel
    project_channel_id: String
  },
  {
    timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' }
  }
);

MissionSchema.index({ workspaceId: 1, status: 1 });
MissionSchema.index({ workspaceId: 1, created_at: -1 });
MissionSchema.index({ assigned_members: 1 });

export const Mission = mongoose.model<IMission>('Mission', MissionSchema);
