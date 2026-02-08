
import mongoose from 'mongoose';
import { OrganizationAccount } from '../models/OrganizationAccount.js';
import { User } from '../models/User.js';
import { Workspace } from '../models/Workspace.js';
import { AuthService } from '../services/auth.service.js';
import { ProjectService } from '../services/project.service.js';
import { connectDB } from '../db/connection.js';
import bcrypt from 'bcryptjs';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const verifyOwnerLogin = async () => {
    try {
        await connectDB();
        console.log('📡 Connected to Neural Database\n');

        const testOrgEmail = 'org_admin@company.com';
        const testUserEmail = 'individual@user.com';
        const testPass = 'SecurePass123';

        // Cleanup
        await OrganizationAccount.deleteOne({ admin_email: testOrgEmail });
        await User.deleteOne({ email: testUserEmail });
        await Workspace.deleteMany({
            $or: [
                { project_name: 'Org Workspace Test' },
                { project_name: 'Personal Workspace Test' }
            ]
        });

        console.log('=== SCENARIO 1: Organization Workspace ===\n');

        // 1. Register Organization
        console.log('1️⃣  Registering Organization...');
        const orgRes = await AuthService.registerOrganization({
            name: 'Test Corporation',
            adminEmail: testOrgEmail,
            adminName: 'Admin User',
            password: testPass,
            industry: 'Technology',
            size: '11-50',
            country: 'USA',
            coords: { lat: 0, lng: 0 },
            services: ['AI', 'Cloud']
        });
        console.log(`✅ Organization registered: ${orgRes.organization.org_name}`);
        console.log(`   - Admin Email: ${orgRes.organization.admin_email}`);
        console.log(`   - Org ID: ${orgRes.organization.org_id}\n`);

        // 2. Create Organization Workspace
        console.log('2️⃣  Creating Organization Workspace...');
        const orgWsRes = await ProjectService.createProject(orgRes.organization, {
            name: 'Org Workspace Test',
            industry: 'Enterprise AI',
            size: '51-200',
            ownerType: 'ORG',
            orgId: orgRes.organization.org_id
        });
        console.log(`✅ Workspace created: ${orgWsRes.project.project_name}`);
        console.log(`   - Owner Type: ${orgWsRes.project.ownerType}`);
        console.log(`   - Owner Org ID: ${orgWsRes.project.ownerOrgId}`);
        console.log(`   - Workspace ID: ${orgWsRes.project.workspace_id}\n`);

        // 3. Login via Tactical Portal (Organization Admin)
        console.log('3️⃣  Testing Tactical Login (Org Admin)...');
        const orgLoginRes = await AuthService.memberLogin({
            email: testOrgEmail,
            password: testPass,
            workspaceId: orgWsRes.project.workspace_id
        });
        console.log(`✅ Tactical Login SUCCESSFUL`);
        console.log(`   - Role: ${orgLoginRes.user.role}`);
        console.log(`   - Name: ${orgLoginRes.user.name}`);
        console.log(`   - Workspace: ${orgLoginRes.project.project_name}\n`);

        console.log('=== SCENARIO 2: Personal Workspace ===\n');

        // 4. Register Individual User
        console.log('4️⃣  Registering Individual User...');
        const userRes = await AuthService.registerUser({
            name: 'John Doe',
            email: testUserEmail,
            password: testPass
        });
        console.log(`✅ User registered: ${userRes.user.name}`);
        console.log(`   - Email: ${userRes.user.email}`);
        console.log(`   - User ID: ${userRes.user.user_id}\n`);

        // 5. Create Personal Workspace
        console.log('5️⃣  Creating Personal Workspace...');
        const personalWsRes = await ProjectService.createProject(userRes.user, {
            name: 'Personal Workspace Test',
            industry: 'Freelance',
            size: '1-10',
            ownerType: 'USER',
            userId: userRes.user.user_id
        });
        console.log(`✅ Workspace created: ${personalWsRes.project.project_name}`);
        console.log(`   - Owner Type: ${personalWsRes.project.ownerType}`);
        console.log(`   - Owner User ID: ${personalWsRes.project.ownerUserId}`);
        console.log(`   - Workspace ID: ${personalWsRes.project.workspace_id}\n`);

        // 6. Login via Tactical Portal (Individual User)
        console.log('6️⃣  Testing Tactical Login (Individual User)...');
        const userLoginRes = await AuthService.memberLogin({
            email: testUserEmail,
            password: testPass,
            workspaceId: personalWsRes.project.workspace_id
        });
        console.log(`✅ Tactical Login SUCCESSFUL`);
        console.log(`   - Role: ${userLoginRes.user.role}`);
        console.log(`   - Name: ${userLoginRes.user.name}`);
        console.log(`   - Workspace: ${userLoginRes.project.project_name}\n`);

        console.log('🎯 ALL TESTS PASSED - Professional Data Flow Verified!\n');

    } catch (error) {
        console.error('❌ Verification Failed:', error);
        console.error(error);
    } finally {
        await mongoose.disconnect();
        process.exit(0);
    }
};

verifyOwnerLogin();
