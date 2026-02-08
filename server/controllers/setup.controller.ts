
import { Request, Response } from 'express';
import { Role } from '../models/Role.js';
import { Speciality } from '../models/Speciality.js';
import { SubSpeciality } from '../models/SubSpeciality.js';
import { Position } from '../models/Position.js';

export class SetupController {
    // POSITIONS
    static async getPositions(req: Request, res: Response) {
        try {
            const positions = await Position.find().sort({ level: 1, name: 1 });
            res.json(positions);
        } catch (error: any) {
            res.status(500).json({ error: error.message });
        }
    }

    static async createPosition(req: Request, res: Response) {
        try {
            const { name, level } = req.body;
            const position = new Position({ name, level });
            await position.save();
            res.status(201).json(position);
        } catch (error: any) {
            if (error.code === 11000) res.status(400).json({ error: 'Position already exists' });
            else res.status(500).json({ error: error.message });
        }
    }

    static async deletePosition(req: Request, res: Response) {
        try {
            const { id } = req.params;
            await Position.findByIdAndDelete(id);
            res.json({ message: 'Position deleted' });
        } catch (error: any) {
            res.status(500).json({ error: error.message });
        }
    }

    // ROLES
    static async getRoles(req: Request, res: Response) {
        try {
            const count = await Role.countDocuments();
            if (count === 0) {
                await Role.insertMany([
                    { name: 'Frontend', isCustom: false, icon: 'Layout' },
                    { name: 'Backend', isCustom: false, icon: 'Server' },
                    { name: 'AI', isCustom: false, icon: 'Brain' }
                ]);
            }
            const roles = await Role.find().sort({ isCustom: 1, name: 1 });
            res.json(roles);
        } catch (error: any) {
            res.status(500).json({ error: error.message });
        }
    }

    static async createRole(req: Request, res: Response) {
        try {
            const { name, icon } = req.body;
            const role = new Role({ name, isCustom: true, icon });
            await role.save();
            res.status(201).json(role);
        } catch (error: any) {
            if (error.code === 11000) {
                return res.status(400).json({ error: 'Role already exists' });
            }
            res.status(500).json({ error: error.message });
        }
    }

    static async updateRole(req: Request, res: Response) {
        try {
            const { id } = req.params;
            const { name } = req.body;
            const role = await Role.findByIdAndUpdate(id, { name }, { new: true });
            if (!role) return res.status(404).json({ error: 'Role not found' });
            res.json(role);
        } catch (error: any) {
            res.status(500).json({ error: error.message });
        }
    }

    static async deleteRole(req: Request, res: Response) {
        try {
            const { id } = req.params;
            const role = await Role.findById(id);
            if (!role) return res.status(404).json({ error: 'Role not found' });
            if (!role.isCustom) return res.status(403).json({ error: 'Cannot delete default roles' });
            await Role.findByIdAndDelete(id);
            res.json({ message: 'Role deleted' });
        } catch (error: any) {
            res.status(500).json({ error: error.message });
        }
    }

    // SPECIALITIES
    static async getSpecialities(req: Request, res: Response) {
        try {
            const specialities = await Speciality.find().sort({ name: 1 });
            res.json(specialities);
        } catch (error: any) {
            res.status(500).json({ error: error.message });
        }
    }

    static async createSpeciality(req: Request, res: Response) {
        try {
            const { name } = req.body;
            const speciality = new Speciality({ name });
            await speciality.save();
            res.status(201).json(speciality);
        } catch (error: any) {
            if (error.code === 11000) res.status(400).json({ error: 'Speciality already exists' });
            else res.status(500).json({ error: error.message });
        }
    }

    static async updateSpeciality(req: Request, res: Response) {
        try {
            const { id } = req.params;
            const { name } = req.body;
            const speciality = await Speciality.findByIdAndUpdate(id, { name }, { new: true });
            if (!speciality) return res.status(404).json({ error: 'Speciality not found' });
            res.json(speciality);
        } catch (error: any) {
            res.status(500).json({ error: error.message });
        }
    }

    static async deleteSpeciality(req: Request, res: Response) {
        try {
            const { id } = req.params;
            await Speciality.findByIdAndDelete(id);
            await SubSpeciality.deleteMany({ specialityId: id });
            res.json({ message: 'Speciality deleted' });
        } catch (error: any) {
            res.status(500).json({ error: error.message });
        }
    }

    // SUB-SPECIALITIES
    static async getSubSpecialities(req: Request, res: Response) {
        try {
            const { specialityId } = req.query;
            const query: any = {};
            if (specialityId) query.specialityId = specialityId;
            const subSpecialities = await SubSpeciality.find(query).sort({ name: 1 });
            res.json(subSpecialities);
        } catch (error: any) {
            res.status(500).json({ error: error.message });
        }
    }

    static async createSubSpeciality(req: Request, res: Response) {
        try {
            const { name, specialityId } = req.body;
            const count = await SubSpeciality.countDocuments({ specialityId });
            if (count >= 3) {
                return res.status(400).json({ error: 'Max 3 sub-specialities allowed per speciality' });
            }
            const subSpeciality = new SubSpeciality({ name, specialityId });
            await subSpeciality.save();
            res.status(201).json(subSpeciality);
        } catch (error: any) {
            if (error.code === 11000) res.status(400).json({ error: 'Sub-speciality already exists for this speciality' });
            else res.status(500).json({ error: error.message });
        }
    }

    static async updateSubSpeciality(req: Request, res: Response) {
        try {
            const { id } = req.params;
            const { name } = req.body;
            const sub = await SubSpeciality.findByIdAndUpdate(id, { name }, { new: true });
            if (!sub) return res.status(404).json({ error: 'Sub-speciality not found' });
            res.json(sub);
        } catch (error: any) {
            res.status(500).json({ error: error.message });
        }
    }

    static async deleteSubSpeciality(req: Request, res: Response) {
        try {
            const { id } = req.params;
            await SubSpeciality.findByIdAndDelete(id);
            res.json({ message: 'Sub-speciality deleted' });
        } catch (error: any) {
            res.status(500).json({ error: error.message });
        }
    }
}
