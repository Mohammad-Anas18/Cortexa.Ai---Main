import mongoose, { Schema, Document } from 'mongoose';

export interface IInvite extends Document {
    email: string;
    role: string;
    skills: string[];
    squad?: string;
    orgId: mongoose.Types.ObjectId;
    projectId?: mongoose.Types.ObjectId;
    workspaceId?: string; // UUID of the workspace
    status: 'pending' | 'accepted' | 'declined' | 'expired';
    code: string;
    temporaryPassword?: string;
    expiresAt: Date;
    invitedBy: mongoose.Types.ObjectId;
    createdAt: Date;
}

const inviteSchema = new Schema<IInvite>({
    email: { type: String, required: false, lowercase: true, trim: true },
    role: { type: String, required: true },
    skills: [{ type: String }],
    squad: { type: String },
    orgId: { type: Schema.Types.ObjectId, ref: 'OrganizationAccount', required: true },
    projectId: { type: Schema.Types.ObjectId, ref: 'Workspace' },
    workspaceId: { type: String }, // UUID for easier lookup
    status: {
        type: String,
        enum: ['pending', 'accepted', 'declined', 'expired'],
        default: 'pending'
    },
    code: { type: String, required: true, unique: true },
    temporaryPassword: { type: String },
    expiresAt: { type: Date, required: true },
    invitedBy: { type: Schema.Types.ObjectId, ref: 'User', required: true }
}, {
    timestamps: true
});

// Index for finding pending invites for an email
inviteSchema.index({ email: 1, status: 1 });

export const Invite = mongoose.model<IInvite>('Invite', inviteSchema);
