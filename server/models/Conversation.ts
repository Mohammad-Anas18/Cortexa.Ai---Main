import mongoose, { Schema, Document } from 'mongoose';

export interface IConversation extends Document {
    participants: mongoose.Types.ObjectId[];
    scope: 'GLOBAL_DM' | 'ORG_INTERNAL' | 'PROJECT_TEAM' | 'CROSS_ORG_PARTNER';
    name?: string;
    orgId?: mongoose.Types.ObjectId;
    projectId?: mongoose.Types.ObjectId;
    lastMessage?: mongoose.Types.ObjectId;
    createdAt: Date;
    updatedAt: Date;
}

const ConversationSchema = new Schema<IConversation>(
    {
        participants: [{ type: Schema.Types.ObjectId, ref: 'User' }],
        scope: {
            type: String,
            enum: ['GLOBAL_DM', 'ORG_INTERNAL', 'PROJECT_TEAM', 'CROSS_ORG_PARTNER'],
            default: 'GLOBAL_DM'
        },
        name: String,
        orgId: { type: Schema.Types.ObjectId, ref: 'Organization' },
        projectId: { type: Schema.Types.ObjectId, ref: 'Project' },
        lastMessage: { type: Schema.Types.ObjectId, ref: 'Message' }
    },
    { timestamps: true }
);

export const Conversation = mongoose.model<IConversation>('Conversation', ConversationSchema);
