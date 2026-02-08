
import mongoose, { Schema, Document } from 'mongoose';

export interface IRole extends Document {
    name: string;
    isCustom: boolean;
    icon: string;
}

const RoleSchema = new Schema<IRole>({
    name: { type: String, required: true, unique: true },
    isCustom: { type: Boolean, default: true },
    icon: { type: String, default: 'Code' }
});

export const Role = mongoose.model<IRole>('Role', RoleSchema);
