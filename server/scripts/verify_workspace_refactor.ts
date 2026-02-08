
import mongoose from 'mongoose';
import { User } from '../models/User.js';
import { OrganizationAccount } from '../models/OrganizationAccount.js';
import { Workspace } from '../models/Workspace.js';
import { ProjectService } from '../services/project.service.js';
import { connectDB } from '../db/connection.js';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

// Load env
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const verify = async () => {
    try {
        await connectDB();
        console.log('Connected to DB');

        // Cleanup test data
        await User.deleteMany({ email: 'test_ws_refactor@example.com' });
        await OrganizationAccount.deleteMany({ admin_email: 'test_ws_refactor@example.com' });
        await Workspace.deleteMany({ project_name: { $regex: /TEST_WS_REFACTOR/ } });

        // 1. Create User
        const user = new User({
            full_name: 'Test Setup User',
            email: 'test_ws_refactor@example.com',
            password_hash: 'hash',
            user_id: crypto.randomUUID()
        });
        await user.save();
        console.log('User created:', user.user_id);

        // 2. Create Personal Workspace
        console.log('Creating Personal Workspace...');
        const personalWsData = {
            name: 'TEST_WS_REFACTOR_PERSONAL',
            ownerType: 'USER'
        };
        const pWsResult = await ProjectService.createProject(user, personalWsData);
        console.log('Personal Workspace Created:', pWsResult.project.workspace_id);

        if (pWsResult.project.ownerType !== 'USER' || pWsResult.project.ownerUserId !== user.user_id) {
            console.error('FAILED: Personal Workspace owner fields incorrect');
        }

        // 3. Create Org
        const org = new OrganizationAccount({
            org_name: 'Test Org Refactor',
            admin_email: user.email,
            admin_name: user.full_name
        });
        await org.save();
        console.log('Org created:', org.org_id);

        // 4. Create Org Workspace
        console.log('Creating Org Workspace...');
        const orgWsData = {
            name: 'TEST_WS_REFACTOR_ORG',
            ownerType: 'ORG',
            orgId: org._id.toString()
        };
        const oWsResult = await ProjectService.createProject(user, orgWsData);
        console.log('Org Workspace Created:', oWsResult.project.workspace_id);

        if (oWsResult.project.ownerType !== 'ORG' || oWsResult.project.ownerOrgId !== org.org_id) {
            console.error('FAILED: Org Workspace owner fields incorrect');
        }

        // 5. List Workspaces
        console.log('Listing Workspaces...');
        const workspaces = await ProjectService.getAllForUser(user._id.toString());
        console.log(`Found ${workspaces.length} workspaces`);

        const personalFound = workspaces.find(w => w.workspace_id === pWsResult.project.workspace_id);
        const orgFound = workspaces.find(w => w.workspace_id === oWsResult.project.workspace_id);

        if (personalFound && orgFound) {
            console.log('SUCCESS: Both Personal and Org workspaces retrieval verified.');
        } else {
            console.error('FAILED: Could not retrieve both workspaces.');
            if (!personalFound) console.error('Personal WS missing');
            if (!orgFound) console.error('Org WS missing');
        }

    } catch (error) {
        console.error('Verification Failed:', error);
    } finally {
        await mongoose.disconnect();
        process.exit();
    }
};

verify();
