
import mongoose, { Schema, Document } from 'mongoose';

export interface IPosition extends Document {
    name: string;
    level?: number;
}

const PositionSchema: Schema = new Schema({
    name: { type: String, required: true, unique: true },
    level: { type: Number, default: 0 }
}, { timestamps: true });

export const Position = mongoose.model<IPosition>('Position', PositionSchema);
