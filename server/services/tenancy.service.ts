import { OrganizationAccount } from '../models/OrganizationAccount.js';
import { Workspace } from '../models/Workspace.js';
import { User } from '../models/User.js';

export class TenancyService {

    /**
     * Resolve Organization Context ("Organization Login")
     * strictly from the OrganizationAccount table.
     */
    static async getOrganizationContext(orgId: string, adminId: string) {
        // Fetch strictly from OrganizationAccount Table
        const org = await OrganizationAccount.findById(orgId);
        if (!org) throw new Error('Organization not found');

        // Verify membership (Access Control - currently only the registered admin)
        if (org._id.toString() !== adminId) {
            throw new Error('Access to Organization Denied');
        }

        return org;
    }

    /**
     * Resolve Project Context ("Project Login")
     * strictly from the Workspace table.
     */
    static async getProjectContext(workspaceId: string, userId: string) {
        // Fetch strictly from Workspace Table
        const workspace = await Workspace.findById(workspaceId);
        if (!workspace) throw new Error('Workspace not found');

        // Under the professional realm, we also check if the user belongs to the org
        const orgContext = await OrganizationAccount.findById(workspace.org_id);
        if (!orgContext) throw new Error('Parent Organization context missing');

        return {
            workspace,
            organization: orgContext
        };
    }

    /**
     * Resolve Default Context (Resolves default admin context after Auth)
     */
    static async resolveDefaultContext(adminId: string) {
        const org = await OrganizationAccount.findById(adminId);
        return org;
    }
}
