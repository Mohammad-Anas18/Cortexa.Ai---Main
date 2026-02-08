import bcrypt from 'bcryptjs';
import { User, IUser } from '../models/User.js';
import { generateToken } from '../middleware/auth.js';
import { OrganizationAccount } from '../models/OrganizationAccount.js';
import { ProjectMember } from '../models/ProjectMember.js';
import { Workspace } from '../models/Workspace.js';
import { Invite } from '../models/Invite.js';
import { emailService } from './email.service.js';

export class AuthService {
    /**
     * Register a new Individual Identity (Users Table - Identity Layer)
     */
    static async registerUser(data: any) {
        const email = data.email.toLowerCase().trim();
        const { name, password, authProvider = 'local' } = data;

        const existingUser = await User.findOne({ email });
        if (existingUser) {
            throw new Error('Identity already initialized for this email');
        }

        const passwordHash = await bcrypt.hash(password, 10);

        const newUser = new User({
            full_name: name,
            email,
            password_hash: passwordHash,
            auth_provider: authProvider,
            is_verified: false
        });

        await newUser.save();

        const token = generateToken(newUser._id.toString());
        let message = 'Identity initialized successfully';

        // Send Welcome Email
        try {
            await emailService.sendMail(
                email,
                'Welcome to Cortexa',
                `<h1>Welcome, ${name}</h1><p>Your identity has been established within the Cortexa network.</p><p>Get started by exploring verify your workspaces.</p>`
            );
            message += '. Confirmation email sent.';
        } catch (emailError) {
            console.error('Failed to send welcome email:', emailError);
            message += ', but failed to send confirmation email.';
        }

        return {
            user: {
                _id: newUser._id,
                user_id: newUser.user_id,
                name: newUser.full_name,
                email: newUser.email,
                role: 'User'
            },
            token,
            message
        };
    }

    /**
     * Register a new Organization Admin (Organization_Accounts)
     */
    static async registerOrganization(data: any) {
        const adminEmail = (data.adminEmail || data.email)?.toLowerCase().trim();
        const { name, adminName, password, industry, size, country, coords, services } = data;

        if (!adminEmail) {
            throw new Error('Admin email is required');
        }

        const existingOrg = await OrganizationAccount.findOne({ admin_email: adminEmail });
        if (existingOrg) {
            throw new Error('This admin email is already registered');
        }

        const passwordHash = await bcrypt.hash(password, 10);

        const orgAccount = new OrganizationAccount({
            org_name: name,
            admin_email: adminEmail,
            admin_name: adminName || name, // Save admin's name
            password_hash: passwordHash,
            admin_role: 'Founder',
            industry,
            size,
            country,
            geo_location: coords,
            services
        });

        await orgAccount.save();

        const token = generateToken(orgAccount._id.toString());

        return {
            organization: orgAccount,
            token,
            user: {
                _id: orgAccount._id,
                name: adminName || name,
                email: adminEmail,
                role: 'Admin'
            }
        };
    }

    /**
     * Admin Login (Organization_Accounts)
     * Professional organization administrator authentication
     */
    static async adminLogin(data: any) {
        const { email, password } = data;
        const normalizedEmail = email.toLowerCase().trim();

        console.log(`[AUTH] Organization admin login attempt: ${normalizedEmail}`);

        const orgAccount = await OrganizationAccount.findOne({ admin_email: normalizedEmail });
        if (!orgAccount) {
            console.warn(`[AUTH] Organization admin not found: ${normalizedEmail}`);
            throw new Error('Invalid credentials. Please verify your organization admin email.');
        }

        const isValid = await bcrypt.compare(password, orgAccount.password_hash);
        if (!isValid) {
            console.warn(`[AUTH] Invalid password for organization admin: ${normalizedEmail}`);
            throw new Error('Invalid credentials. Please check your password.');
        }

        console.log(`[AUTH] ✅ Organization admin login successful: ${orgAccount.org_name} | Admin: ${normalizedEmail}`);

        const token = generateToken(orgAccount._id.toString());

        return {
            organization: orgAccount,
            token,
            user: {
                _id: orgAccount._id,
                name: orgAccount.admin_name || orgAccount.org_name,
                email: orgAccount.admin_email,
                role: 'Admin',
                org_id: orgAccount.org_id,
                org_name: orgAccount.org_name
            }
        };
    }

    /**
     * Identify all workspaces associated with an email (Owner or Member)
     */
    static async identifyWorkspaces(email: string) {
        const normalizedEmail = email.toLowerCase().trim();
        const workspaces: any[] = [];

        // 1. Check for ProjectMember associations
        const memberships = await ProjectMember.find({ email: normalizedEmail }).select('workspace_id');
        const memberWsIds = memberships.map(m => m.workspace_id);

        // 2. Check for User (Individual) ownership
        const user = await User.findOne({ email: normalizedEmail }).select('user_id');
        if (user) {
            const ownedWs = await Workspace.find({ ownerType: 'USER', ownerUserId: user.user_id }).select('workspace_id');
            ownedWs.forEach(w => {
                if (!memberWsIds.includes(w.workspace_id)) memberWsIds.push(w.workspace_id);
            });
        }

        // 3. Check for Organization ownership
        const org = await OrganizationAccount.findOne({ admin_email: normalizedEmail }).select('org_id');
        if (org) {
            const orgOwnedWs = await Workspace.find({ ownerType: 'ORG', ownerOrgId: org.org_id }).select('workspace_id');
            orgOwnedWs.forEach(w => {
                if (!memberWsIds.includes(w.workspace_id)) memberWsIds.push(w.workspace_id);
            });
        }

        if (memberWsIds.length > 0) {
            const wsDetails = await Workspace.find({ workspace_id: { $in: memberWsIds } })
                .select('workspace_id project_name industry size');
            workspaces.push(...wsDetails);
        }

        return workspaces;
    }

    /**
     * Professional Workspace Login (The Tactical Portal)
     * Handles Members, Users (Owners), and Org Admins (Owners)
     * Enhanced with professional error handling and workspace context
     */
    static async memberLogin(data: any) {
        const { email, password, workspaceId } = data;
        const normalizedEmail = email.toLowerCase().trim();

        console.log(`[AUTH] Workspace login attempt for: ${normalizedEmail}${workspaceId ? ` | Workspace: ${workspaceId}` : ''}`);

        // 1. Get associated workspaces to handle ambiguity
        const associatedWs = await this.identifyWorkspaces(normalizedEmail);

        if (associatedWs.length === 0) {
            console.warn(`[AUTH] No workspace associations found for: ${normalizedEmail}`);
            throw new Error('No workspace access found. Please contact your organization administrator or create a personal workspace.');
        }

        console.log(`[AUTH] Found ${associatedWs.length} workspace association(s) for ${normalizedEmail}`);

        // 2. Handle Ambiguity: If no workspaceId provided and multiple associations exist
        if (!workspaceId && associatedWs.length > 1) {
            console.log(`[AUTH] Multiple workspaces detected, returning selection UI`);
            return {
                type: 'AMBIGUITY',
                workspaces: associatedWs.map(ws => ({
                    workspace_id: ws.workspace_id,
                    project_name: ws.project_name,
                    industry: ws.industry,
                    size: ws.size,
                    _id: ws._id
                })),
                message: 'Multiple missions detected. Please select one.'
            };
        }

        // 3. Resolve Target Workspace (Professional Lookup: UUID or MongoDB ID)
        const targetWsId = workspaceId || associatedWs[0].workspace_id;
        const workspace = await Workspace.findOne({
            $or: [
                { workspace_id: targetWsId },
                { _id: targetWsId.length === 24 ? targetWsId : null }
            ].filter(Boolean)
        });

        if (!workspace) {
            console.error(`[AUTH] Workspace not found: ${targetWsId}`);
            throw new Error('Workspace not found. It may have been deleted or you no longer have access.');
        }

        console.log(`[AUTH] Target workspace resolved: ${workspace.project_name} (${workspace.workspace_id})`);

        // 4. Authenticate Identity
        let identity: any = null;
        let role = 'Specialist';

        // Priority 1: ProjectMember (Explicit context)
        const member = await ProjectMember.findOne({ email: normalizedEmail, workspace_id: targetWsId });
        if (member) {
            identity = member;
            role = member.role;
        } else {
            // Priority 2: Workspace Owner (Individual)
            const user = await User.findOne({ email: normalizedEmail });
            if (user && workspace.ownerUserId === user.user_id) {
                identity = user;
                role = 'Commander'; // Owner role in tactical view
            } else {
                // Priority 3: Organization Admin (Owner)
                const org = await OrganizationAccount.findOne({ admin_email: normalizedEmail });
                if (org && workspace.ownerOrgId === org.org_id) {
                    identity = org;
                    role = 'Commander';
                }
            }
        }

        if (!identity || !identity.password_hash) {
            console.error(`[AUTH] Identity verification failed for ${normalizedEmail} in workspace ${workspace.workspace_id}`);
            throw new Error('Access denied. Your account may not have proper credentials configured.');
        }

        const isValid = await bcrypt.compare(password, identity.password_hash);
        if (!isValid) {
            console.warn(`[AUTH] Invalid password attempt for ${normalizedEmail} in workspace ${workspace.workspace_id}`);
            throw new Error('Invalid credentials. Please check your email and password.');
        }

        console.log(`[AUTH] ✅ Successful login: ${normalizedEmail} | Role: ${role} | Workspace: ${workspace.project_name}`);

        const token = generateToken(identity._id.toString());

        return {
            member: identity,
            project: workspace,
            token,
            user: {
                _id: identity._id,
                name: (identity as any).full_name || (identity as any).admin_name || identity.email.split('@')[0],
                email: identity.email || (identity as any).admin_email,
                role,
                workspace_id: targetWsId
            },
            // Enhanced workspace context for frontend
            workspaceContext: {
                workspace_id: workspace.workspace_id,
                name: workspace.project_name,
                industry: workspace.industry,
                ownerType: workspace.ownerType,
                ai_mode: workspace.ai_mode,
                team_topology: workspace.team_topology
            }
        };
    }

    /**
     * Invite Login (Invites Table - Fallback for new members)
     */
    static async inviteLogin(data: any) {
        const { email, password } = data;
        const normalizedEmail = email.toLowerCase().trim();

        const invite = await Invite.findOne({
            email: normalizedEmail,
            status: 'pending'
        });

        if (!invite || !invite.temporaryPassword) {
            console.warn(`[AUTH] Invite login failed: No pending invite found for ${normalizedEmail}`);
            throw new Error('Invalid credentials');
        }

        // Check if password matches temporary password
        let isValid = false;
        if (invite.temporaryPassword.startsWith('$2')) {
            isValid = await bcrypt.compare(password, invite.temporaryPassword);
        } else {
            isValid = password.trim() === invite.temporaryPassword.trim();
        }

        if (!isValid) {
            throw new Error('Invalid credentials');
        }

        // Return invite data as a "User" profile
        const token = generateToken(invite._id.toString());

        // Get workspace context if available
        let project = null;
        if (invite.projectId) {
            project = await Workspace.findById(invite.projectId);
        }

        return {
            invite,
            project,
            token,
            user: {
                _id: invite._id,
                name: invite.email.split('@')[0],
                email: invite.email,
                role: invite.role,
                workspace_id: invite.workspaceId
            }
        };
    }

    /**
     * Legacy/Individual User Login (Users Table)
     */
    static async login(data: any) {
        const { email, password } = data;

        const user = await User.findOne({ email: email.toLowerCase().trim() });
        if (!user) {
            console.warn(`[AUTH] Login failed: User not found for email ${email}`);
            throw new Error('Invalid credentials');
        }

        const isValid = await bcrypt.compare(password, user.password_hash);
        if (!isValid) {
            console.warn(`[AUTH] Login failed: Invalid password for user ${email}`);
            throw new Error('Invalid credentials');
        }

        console.log(`[AUTH] ✅ User login successful: ${user.email}`);

        const organizationId = await this.getUserOrgId(user._id.toString());
        const token = generateToken(user._id.toString());

        return {
            user: {
                _id: user._id,
                user_id: user.user_id,
                name: user.full_name,
                email: user.email,
                orgId: organizationId,
                created_at: user.created_at,
            },
            token
        };
    }

    /**
     * Get Current Professional User Profile (Organization or Member)
     */
    static async getCurrentUser(id: string) {
        // Attempt search in OrganizationAccount domain
        const admin = await OrganizationAccount.findById(id);
        if (admin) {
            return {
                _id: admin._id,
                name: admin.admin_name || admin.org_name,
                email: admin.admin_email,
                role: 'Admin',
                type: 'organization'
            };
        }

        // Attempt search in ProjectMember domain
        const member = await ProjectMember.findById(id);
        if (member) {
            return {
                _id: member._id,
                name: member.email.split('@')[0],
                email: member.email,
                role: member.role,
                type: 'member',
                workspace_id: member.workspace_id
            };
        }

        // Fallback to standalone User model
        const user = await User.findById(id);
        if (user) {
            return {
                _id: user._id,
                user_id: user.user_id,
                name: user.full_name,
                email: user.email,
                role: user.role,
                type: 'individual'
            };
        }

        // Final fallback to Invite model (for pending invite sessions)
        const invite = await Invite.findById(id);
        if (invite) {
            return {
                _id: invite._id,
                name: invite.email.split('@')[0],
                email: invite.email,
                role: invite.role,
                type: 'invite',
                workspace_id: invite.workspaceId
            };
        }

        throw new Error('User not found');
    }

    private static async getUserOrgId(userId: string) {
        // Find if this user is a registered Admin in OrganizationAccount
        const adminOrg = await OrganizationAccount.findById(userId);
        if (adminOrg) return adminOrg._id;

        // The original logic for ProjectMember and Workspace is removed as per instruction
        // to use new professional models and remove legacy imports.
        // If a user from the legacy 'User' collection is not an OrganizationAccount admin,
        // and ProjectMember/Workspace are no longer considered for legacy user org ID,
        // then we return null.
        return null;
    }
}
