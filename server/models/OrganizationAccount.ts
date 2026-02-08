import mongoose, { Schema, Document } from 'mongoose';
import { v4 as uuidv4 } from 'uuid';
import crypto from 'crypto';

export interface IOrganizationAccount extends Document {
    org_id: string;
    org_name: string;
    industry: string;
    size: '1-10' | '11-50' | '51-200' | '200+';
    country: string;
    geo_location: {
        lat: number;
        lng: number;
    };
    admin_email: string;
    admin_name: string;
    password_hash?: string;
    admin_role: string;
    googleId?: string;
    githubId?: string;
    services: string[];
    settings: any;
    created_at: Date;
    updated_at: Date;
}

const OrganizationAccountSchema = new Schema<IOrganizationAccount>(
    {
        org_id: {
            type: String,
            default: () => uuidv4(),
            unique: true,
            required: true
        },
        org_name: { type: String, required: true },
        industry: { type: String },
        size: {
            type: String,
            enum: ['1-10', '11-50', '51-200', '200+']
        },
        country: { type: String },
        geo_location: {
            lat: { type: Number },
            lng: { type: Number }
        },
        admin_email: {
            type: String,
            required: true,
            unique: true
        },
        admin_name: { type: String },
        password_hash: { type: String, required: false },
        admin_role: { type: String, default: 'Founder' },
        googleId: { type: String, unique: true, sparse: true },
        githubId: { type: String, unique: true, sparse: true },
        services: [{ type: String }],
        settings: { type: Schema.Types.Mixed, default: {} }
    },
    {
        timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' },
        collection: 'organization_accounts'
    }
);

export const OrganizationAccount = mongoose.model<IOrganizationAccount>('OrganizationAccount', OrganizationAccountSchema);
