import { OrganizationAccount, IOrganizationAccount } from '../models/OrganizationAccount.js';
import { Workspace } from '../models/Workspace.js';
import mongoose from 'mongoose';

export class OrganizationService {

    /**
     * Get organization by ID securely (Organization_Accounts Domain)
     */
    static async getOrganizationById(id: string, adminId: string): Promise<IOrganizationAccount> {
        const org = await OrganizationAccount.findOne({
            $or: [
                { _id: (id && id.length === 24) ? id : undefined },
                { org_id: id }
            ].filter(Boolean)
        });

        if (!org) throw new Error('Organization not found');

        // Security check: Either the requested org is the login session OR the admin owns it
        if (org._id.toString() !== adminId) {
            const { User } = await import('../models/User.js');
            const user = await User.findById(adminId);
            if (!user || org.admin_email !== user.email) {
                throw new Error('Access Denied');
            }
        }

        return org;
    }

    /**
     * Get all organization accounts for an admin (Protected)
     */
    static async getAllForAdmin(adminId: string): Promise<IOrganizationAccount[]> {
        // 1. Check if the adminId is an Organization ID directly
        const directOrg = await OrganizationAccount.findById(adminId);
        if (directOrg) {
            return [directOrg];
        }

        // 2. Check if the adminId belongs to a User who manages Orgs
        const { User } = await import('../models/User.js');
        const user = await User.findById(adminId);
        if (user) {
            return await OrganizationAccount.find({ admin_email: user.email }).sort({ created_at: -1 });
        }

        return [];
    }
}
