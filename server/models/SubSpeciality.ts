
import mongoose, { Schema, Document } from 'mongoose';

export interface ISubSpeciality extends Document {
    name: string;
    specialityId: mongoose.Types.ObjectId;
}

const SubSpecialitySchema = new Schema<ISubSpeciality>({
    name: { type: String, required: true },
    specialityId: { type: Schema.Types.ObjectId, ref: 'Speciality', required: true }
});

SubSpecialitySchema.index({ name: 1, specialityId: 1 }, { unique: true });

export const SubSpeciality = mongoose.model<ISubSpeciality>('SubSpeciality', SubSpecialitySchema);
