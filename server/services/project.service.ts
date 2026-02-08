import { Invite } from '../models/Invite.js';
import { OrganizationAccount } from '../models/OrganizationAccount.js';
import { Workspace } from '../models/Workspace.js';
import { ProjectMember } from '../models/ProjectMember.js';
import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';

export class ProjectService {

    /**
     * Create a new professional Workspace (Mission Logic)
     * Enhanced with validation and professional logging
     */
    static async createProject(user: any, data: any) {
        const {
            name, industry, size, objectives,
            tech_stack, risk_vectors, ai_mode, team_topology,
            timeline, squads, tools,
            ownerType, // 'USER' or 'ORG' - strict
            orgId,     // For ORG
            userId     // For USER (if explicitly passed, or derived from req.user)
        } = data;

        console.log(`[WORKSPACE] Creating workspace: ${name} | Owner Type: ${ownerType || 'auto-detect'}`);

        // Validation
        if (!name || name.trim().length === 0) {
            throw new Error('Workspace name is required and cannot be empty');
        }

        if (name.length > 100) {
            throw new Error('Workspace name must be less than 100 characters');
        }

        // Strict Ownership Validation
        if (ownerType === 'ORG') {
            if (!orgId) throw new Error('Organization ID is required for Organization Workspaces');
            if (userId) throw new Error('Cannot set User ID for Organization Workspace');
        } else if (ownerType === 'USER') {
            if (orgId) throw new Error('Cannot set Organization ID for Personal Workspace');
            // Professional Fallback: Allow userId from data, user_id (global), or member_id (tactical)
            const resolvedUserId = userId || user?.user_id || user?.member_id || (user?._id ? user._id.toString() : null);
            if (!resolvedUserId) throw new Error('User ID is required for Personal Workspaces');
            data.userId = resolvedUserId;
        } else {
            // Fallback inference
            if (orgId && !userId) {
                data.ownerType = 'ORG';
            } else if ((userId || user?.user_id || user?.member_id) && !orgId) {
                data.ownerType = 'USER';
            } else if (!orgId && !userId && user) {
                data.ownerType = 'USER';
            } else {
                throw new Error('Ambiguous ownership: Provide either Organization ID or User ID');
            }
        }

        const finalOwnerType = data.ownerType || (orgId ? 'ORG' : 'USER');

        const workspaceData: any = {
            project_name: name,
            industry,
            size,
            objectives,
            tech_stack: tech_stack || [],
            risk_vectors,
            ai_mode,
            team_topology,
            timeline,
            squads: squads || [],
            tools: tools || {},
            ownerType: finalOwnerType
        };

        let organization = null;

        if (finalOwnerType === 'ORG') {
            // Organization Workspace Logic - Support both MongoID and UUID
            const orgAccount = await OrganizationAccount.findOne({
                $or: [
                    { _id: (orgId && orgId.length === 24) ? orgId : undefined },
                    { org_id: orgId }
                ].filter(Boolean)
            });

            if (!orgAccount) {
                throw new Error('Organization not found');
            }

            // Verify Access (Optional check for Admin consistency)
            if (user && orgAccount.admin_email !== user.email) {
                // console.warn(`Access check: User ${user.email} creating project for Org ${orgAccount.org_id} managed by ${orgAccount.admin_email}`);
            }

            workspaceData.ownerOrgId = orgAccount.org_id; // UUID
            workspaceData.org_id = orgAccount.org_id;     // Legacy
            workspaceData.org_ref = orgAccount._id;       // Ref

            organization = orgAccount;

        } else {
            // Personal Workspace Logic
            // Use the explicit userId from data if present (for Admin creating for others?), else logged-in user
            const targetUserId = userId || user.user_id;
            if (!targetUserId) throw new Error('User UUID missing');

            workspaceData.ownerUserId = targetUserId;
            // Ensure organization fields are NULL
            workspaceData.ownerOrgId = null;
            workspaceData.org_id = null;
            workspaceData.org_ref = null;
        }

        // 2. Create the Workspace
        const workspace = new Workspace(workspaceData);
        await workspace.save();

        console.log(`[WORKSPACE] ✅ Workspace created successfully: ${workspace.project_name} (${workspace.workspace_id})`);
        console.log(`[WORKSPACE] Owner: ${finalOwnerType === 'ORG' ? `Organization ${organization?.org_name}` : `User ${workspace.ownerUserId}`}`);

        return { project: workspace, organization };
    }

    /**
     * Get Basic Public Workspace Info
     */
    static async getPublicWorkspaceInfo(workspaceId: string) {
        const workspace = await Workspace.findOne({
            $or: [
                { workspace_id: workspaceId },
                { _id: workspaceId.length === 24 ? workspaceId : null }
            ].filter(Boolean)
        }).select('workspace_id project_name industry size');
        if (!workspace) throw new Error('Workspace not found');
        return workspace;
    }

    /**
     * Get all workspaces for an organization
     */
    static async getProjectsByOrgId(orgId: string) {
        // orgId here is the UUID string
        return await Workspace.find({ org_id: orgId }).sort({ created_at: -1 });
    }

    /**
     * Get all workspaces associated with a user (Admin or Individual perspective)
     */
    static async getAllForUser(userId: string) {
        let userUUID = null;
        let orgUUIDs: string[] = [];
        let orgMongoIDs: string[] = [];

        // 1. Try to see if this is an Organization Admin session
        const adminOrg = await OrganizationAccount.findById(userId).select('org_id _id admin_email');
        if (adminOrg) {
            orgUUIDs = [adminOrg.org_id];
            orgMongoIDs = [adminOrg._id.toString()];
        } else {
            // 2. Try to see if this is an Individual User session
            const { User } = await import('../models/User.js');
            const userDoc = await User.findById(userId);
            if (userDoc) {
                userUUID = userDoc.user_id;
                // For users, find Orgs where they are the Admin by email
                const managedOrgs = await OrganizationAccount.find({ admin_email: userDoc.email }).select('org_id _id');
                orgUUIDs = managedOrgs.map(o => o.org_id);
                orgMongoIDs = managedOrgs.map(o => o._id.toString());
            } else {
                // 3. Try ProjectMember (Crew) - Use member_id or _id as fallback owner check
                const member = await ProjectMember.findById(userId).select('member_id email');
                if (member) {
                    userUUID = member.member_id;
                    // Also check for workspaces owned by this member's Mongo ID (for direct ownership)
                    const ownedByMongoId = await Workspace.find({ ownerUserId: userId }).select('workspace_id');
                    // We'll handle this in the main query by adding the mongo ID to userUUID checks if needed,
                    // but usually using the member_id is cleaner.
                }
            }
        }

        if (!userUUID && orgUUIDs.length === 0 && !userId) {
            return [];
        }

        const query: any = { $or: [] };

        if (userUUID) {
            query.$or.push({ ownerType: 'USER', ownerUserId: userUUID });
        }

        // Always include direct ownership by Mongo ID as a safety net
        query.$or.push({ ownerType: 'USER', ownerUserId: userId });

        if (orgUUIDs.length > 0) {
            query.$or.push({ ownerType: 'ORG', ownerOrgId: { $in: [...orgUUIDs, ...orgMongoIDs] } });
            query.$or.push({ org_id: { $in: orgUUIDs } }); // Legacy UUID
            query.$or.push({ org_ref: { $in: orgMongoIDs } }); // Legacy Ref
        }

        return await Workspace.find(query).sort({ updated_at: -1 });
    }

    /**
     * Get all members associated with a specific workspace.
     */
    static async getProjectMembers(workspaceId: string, currentUser?: any) {
        const workspace = await Workspace.findOne({ workspace_id: workspaceId });
        if (!workspace) throw new Error('Workspace not found');

        const members = await ProjectMember.find({ workspace_id: workspaceId });
        const invites = await Invite.find({ projectId: workspace._id });

        // Resolve names for members (derive from email if not present)
        const enrichedMembers = members.map(m => ({
            ...m.toObject(),
            name: m.email ? m.email.split('@')[0] : 'Unknown Member' // Fallback for now, could lookup User
        }));

        // Normalize User Context: Handle IOrganizationAccount vs IUser vs IProjectMember
        const userEmail = currentUser?.email || (currentUser as any)?.admin_email;
        const userUUID = currentUser?.user_id || (currentUser as any)?.org_id || (currentUser as any)?.member_id || currentUser?._id?.toString();
        const userRole = currentUser?.role || (currentUser as any)?.admin_role || 'crew';

        let viewerRole: 'org_admin' | 'omni' | 'crew' = 'crew';
        let canSeeFullInfo = false;
        let hasAccess = false;

        if (currentUser) {
            // 1. Check if Org Administrator (High Level Access)
            const isOrgAdmin = userRole === 'Admin' || userRole === 'org_admin' || userRole === 'Founder';

            if (isOrgAdmin) {
                // If it's an Org Workspace, verify this admin belongs to the owning Org
                if (workspace.ownerType === 'ORG') {
                    if (workspace.ownerOrgId === (currentUser as any).org_id || workspace.org_ref?.toString() === currentUser._id?.toString()) {
                        hasAccess = true;
                    }
                } else if (workspace.ownerType === 'USER') {
                    // Admins usually have omni-visibility in their org, but if it's strictly a PERSONAL workspace
                    // that isn't connected to an org, we might restrict. For now, let's allow Org Admins to see
                    // workspaces linked to their org.
                    if (workspace.org_ref?.toString() === currentUser._id?.toString() || workspace.org_id === (currentUser as any).org_id) {
                        hasAccess = true;
                    }
                }

                if (hasAccess) {
                    viewerRole = 'org_admin';
                    canSeeFullInfo = true;
                }
            }

            // 2. Check Member Record (Crew Integration)
            if (!hasAccess) {
                const memberRecord = members.find(m => m.email?.toLowerCase() === userEmail?.toLowerCase());
                if (memberRecord) {
                    viewerRole = (memberRecord.role as any) === 'org_admin' ? 'org_admin' : (memberRecord.role as any);
                    hasAccess = true;
                    if (viewerRole === 'omni' || viewerRole === 'org_admin') {
                        canSeeFullInfo = true;
                    }
                }
            }

            // 3. Ownership Override (The "Creator" always has access)
            if (!hasAccess) {
                const isPersonalOwner = workspace.ownerType === 'USER' && workspace.ownerUserId === userUUID;
                const isOrgOwner = workspace.ownerType === 'ORG' && workspace.ownerOrgId === userUUID;

                if (isPersonalOwner || isOrgOwner) {
                    viewerRole = 'omni';
                    canSeeFullInfo = true;
                    hasAccess = true;
                    // console.log('✅ Access granted via Ownership Signature');
                }
            }
        }

        if (!hasAccess) {
            throw new Error('Access Denied: You are not authorized to access this workspace neural network');
        }

        return {
            members: enrichedMembers,
            crew: enrichedMembers.filter(m => m.role === 'crew'),
            omnis: enrichedMembers.filter(m => m.role === 'omni'),
            pendingCrew: invites.filter(i => i.status === 'pending').map(i => ({
                _id: i._id,
                email: i.email,
                role: i.role,
                status: 'invited',
                name: i.email ? i.email.split('@')[0] : 'Unknown Invite'
            })),
            invites: invites,
            stats: {
                total: enrichedMembers.length,
                crew: enrichedMembers.filter(m => m.role === 'crew').length,
                omnis: enrichedMembers.filter(m => m.role === 'omni').length,
                pendingCrew: invites.filter(i => i.status === 'pending').length
            },
            viewerRole,
            canSeeFullInfo
        };
    }

    /**
     * Invite/Assign a member to a workspace (Project_Members)
     */
    static async addMember(user: any, workspaceId: string, memberData: any) {
        const { email, password, role, skills_matrix, squad_name } = memberData;

        const workspace = await Workspace.findOne({ workspace_id: workspaceId });
        if (!workspace) throw new Error('Workspace not found');

        const passwordHash = await bcrypt.hash(password || 'cortexa123', 10);

        const member = new ProjectMember({
            workspace_id: workspaceId,
            workspace_ref: workspace._id,
            email,
            password_hash: passwordHash,
            role,
            skills_matrix,
            squad_name
        });

        await member.save();
        return member;
    }
    /**
     * Remove a member from a workspace.
     */
    static async removeMember(user: any, workspaceId: string, memberId: string) {
        // 1. Verify Workspace
        const workspace = await Workspace.findOne({ workspace_id: workspaceId });
        if (!workspace) throw new Error('Workspace not found');

        // 2. Permission Check
        // Allow if user is Org Admin OR an 'omni'/'org_admin' member of this workspace
        let canRemove = false;

        if (user.role === 'Admin' || user.role === 'org_admin') {
            canRemove = true;
        } else {
            // Check if user is a high-level member of this specific workspace
            const requestor = await ProjectMember.findOne({ email: user.email, workspace_id: workspaceId });
            if (requestor && (requestor.role === 'omni' || requestor.role === 'org_admin')) {
                canRemove = true;
            } // Check if user is the OWNER of the workspace (Personal)
            else if (workspace.ownerType === 'USER' && workspace.ownerUserId === user.user_id) {
                canRemove = true;
            }
        }

        if (!canRemove) {
            throw new Error('Unauthorized: You do not have permission to remove members');
        }

        // 3. Check if member exists
        const member = await ProjectMember.findOne({ _id: memberId, workspace_id: workspaceId });
        if (!member) throw new Error('Member not found in this workspace');

        // 4. Remove Member
        await ProjectMember.deleteOne({ _id: memberId });

        return { message: 'Member removed successfully' };
    }
}
