import mongoose, { Schema, Document } from 'mongoose';
import { v4 as uuidv4 } from 'uuid';

export interface IUser extends Document {
  user_id: string; // UUID
  full_name: string;
  email: string;
  password_hash: string;
  auth_provider: 'local' | 'google' | 'github';
  is_verified: boolean;
  googleId?: string;
  githubId?: string;
  avatar?: string;
  role: string;
  created_at: Date;
  updated_at: Date;
}

const UserSchema = new Schema<IUser>(
  {
    user_id: {
      type: String,
      default: () => uuidv4(),
      unique: true,
      required: true
    },
    full_name: { type: String, required: true },
    email: { type: String, required: true, unique: true },
    password_hash: { type: String, required: false }, // Optional for OAuth
    auth_provider: {
      type: String,
      enum: ['local', 'google', 'github'],
      default: 'local'
    },
    is_verified: { type: Boolean, default: false },
    googleId: { type: String, unique: true, sparse: true },
    githubId: { type: String, unique: true, sparse: true },
    avatar: { type: String },
    role: { type: String, default: 'User' },
  },
  {
    timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' },
  }
);

export const User = mongoose.model<IUser>('User', UserSchema);
