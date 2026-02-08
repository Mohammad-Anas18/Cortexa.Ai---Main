
import mongoose, { Schema, Document } from 'mongoose';

export interface ISpeciality extends Document {
    name: string;
}

const SpecialitySchema = new Schema<ISpeciality>({
    name: { type: String, required: true, unique: true }
});

export const Speciality = mongoose.model<ISpeciality>('Speciality', SpecialitySchema);
