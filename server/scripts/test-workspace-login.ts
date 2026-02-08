
import mongoose from 'mongoose';
import { ProjectMember } from '../models/ProjectMember.js';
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

const verifyLogin = async () => {
    try {
        await connectDB();
        console.log('Connected to DB');

        const testEmail = 'test_member@example.com';
        const testPass = 'password123';
        const testWorkspaceId = 'TEST-WS-LOGIN-001';

        // Cleanup
        await ProjectMember.deleteMany({ email: testEmail });
        await Workspace.deleteMany({ workspace_id: testWorkspaceId });

        // 1. Create Workspace
        const ws = new Workspace({
            workspace_id: testWorkspaceId,
            project_name: 'Test Project Alpha',
            ownerType: 'USER',
            ownerUserId: 'test-user-uuid'
        });
        await ws.save();
        console.log('Test Workspace Created');

        // 2. Create Member
        const passHash = await bcrypt.hash(testPass, 10);
        const member = new ProjectMember({
            workspace_id: testWorkspaceId,
            workspace_ref: ws._id,
            email: testEmail,
            password_hash: passHash,
            role: 'Specialist'
        });
        await member.save();
        console.log('Test Member Created');

        // 3. Test Login with workspaceId
        console.log('Testing Login with workspaceId...');
        const successResult = await AuthService.memberLogin({
            email: testEmail,
            password: testPass,
            workspaceId: testWorkspaceId
        });
        console.log('✅ Login with workspaceId SUCCEEDED');

        // 4. Test Login with WRONG workspaceId
        console.log('Testing Login with WRONG workspaceId...');
        try {
            await AuthService.memberLogin({
                email: testEmail,
                password: testPass,
                workspaceId: 'WRONG-ID'
            });
            console.error('❌ Login with wrong workspaceId should have failed');
        } catch (e) {
            console.log('✅ Login with wrong workspaceId FAILED as expected');
        }

        // 5. Test Login WITHOUT workspaceId (should still work if unique)
        console.log('Testing Login WITHOUT workspaceId...');
        const successResultNoId = await AuthService.memberLogin({
            email: testEmail,
            password: testPass
        });
        console.log('✅ Login WITHOUT workspaceId SUCCEEDED');

        // 6. Test Workspace Creation as a Member (The Professional Fix)
        console.log('Testing Workspace Creation as a Member...');
        const memberUser = successResultNoId.user;
        const newWs = await ProjectService.createProject(memberUser, {
            name: 'Member Owned Project',
            industry: 'Tactical Operations',
            size: '1-10',
            ownerType: 'USER'
        });
        console.log('✅ Workspace Creation by Member SUCCEEDED:', newWs.project.project_name);

        // 7. Test Identify Workspaces
        console.log('Testing Identify Workspaces...');
        const allWs = await AuthService.identifyWorkspaces(testEmail);
        console.log(`✅ Identified ${allWs.length} workspaces for ${testEmail}`);

        // 8. Test Ambiguity Response
        console.log('Creating second membership for same email...');
        const ws2Id = 'TEST-WS-LOGIN-002';
        const ws2 = new Workspace({
            workspace_id: ws2Id,
            project_name: 'Secondary Project Beta',
            ownerType: 'ORG',
            ownerOrgId: 'some-org-id'
        });
        await ws2.save();
        const member2 = new ProjectMember({
            workspace_id: ws2Id,
            workspace_ref: ws2._id,
            email: testEmail,
            password_hash: await bcrypt.hash(testPass, 10),
            role: 'Lead'
        });
        await member2.save();

        console.log('Testing Login with Ambiguity (no workspaceId)...');
        const ambiguityRes = await AuthService.memberLogin({
            email: testEmail,
            password: testPass
        });

        if (ambiguityRes.type === 'AMBIGUITY') {
            console.log('✅ Ambiguity response received as expected');
            console.log(' - Mission count:', (ambiguityRes as any).workspaces.length);
        } else {
            console.error('❌ Expected AMBIGUITY but got something else');
        }

        // Cleanup second workspace
        await ProjectMember.deleteOne({ workspace_id: ws2Id });
        await Workspace.deleteOne({ workspace_id: ws2Id });

    } catch (error) {
        console.error('Verification Failed:', error);
    } finally {
        await mongoose.disconnect();
        process.exit();
    }
};

verifyLogin();
