import mongoose from 'mongoose';
import { Workspace } from '../models/Workspace.js';
import { OrganizationAccount } from '../models/OrganizationAccount.js';
import { User } from '../models/User.js';
import { connectDB } from '../db/connection.js';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const checkWorkspaceData = async () => {
    try {
        await connectDB();
        console.log('📡 Connected to Database\n');

        console.log('=== WORKSPACE DATA AUDIT ===\n');

        // Check all workspaces
        const workspaces = await Workspace.find({}).limit(5);
        console.log(`Found ${workspaces.length} workspaces:\n`);

        for (const ws of workspaces) {
            console.log(`📦 ${ws.project_name}`);
            console.log(`   - Workspace ID: ${ws.workspace_id}`);
            console.log(`   - Owner Type: ${ws.ownerType}`);

            if (ws.ownerType === 'ORG') {
                console.log(`   - Owner Org ID: ${ws.ownerOrgId}`);

                // Find the organization
                const org = await OrganizationAccount.findOne({ org_id: ws.ownerOrgId });
                if (org) {
                    console.log(`   ✅ Organization Found: ${org.org_name}`);
                    console.log(`   - Admin Email: ${org.admin_email}`);
                    console.log(`   - Has Password: ${!!org.password_hash}`);
                } else {
                    console.log(`   ❌ Organization NOT FOUND`);
                }
            } else if (ws.ownerType === 'USER') {
                console.log(`   - Owner User ID: ${ws.ownerUserId}`);

                // Find the user
                const user = await User.findOne({ user_id: ws.ownerUserId });
                if (user) {
                    console.log(`   ✅ User Found: ${user.full_name}`);
                    console.log(`   - Email: ${user.email}`);
                    console.log(`   - Has Password: ${!!user.password_hash}`);
                } else {
                    console.log(`   ❌ User NOT FOUND`);
                }
            }
            console.log('');
        }

        console.log('=== DATA INTEGRITY CHECK ===\n');

        // Check for orphaned workspaces
        const orgWorkspaces = await Workspace.find({ ownerType: 'ORG' });
        let orphanedOrg = 0;
        for (const ws of orgWorkspaces) {
            const org = await OrganizationAccount.findOne({ org_id: ws.ownerOrgId });
            if (!org) orphanedOrg++;
        }

        const userWorkspaces = await Workspace.find({ ownerType: 'USER' });
        let orphanedUser = 0;
        for (const ws of userWorkspaces) {
            const user = await User.findOne({ user_id: ws.ownerUserId });
            if (!user) orphanedUser++;
        }

        console.log(`Total Org Workspaces: ${orgWorkspaces.length}`);
        console.log(`Orphaned Org Workspaces: ${orphanedOrg}`);
        console.log(`Total User Workspaces: ${userWorkspaces.length}`);
        console.log(`Orphaned User Workspaces: ${orphanedUser}\n`);

        if (orphanedOrg === 0 && orphanedUser === 0) {
            console.log('✅ ALL WORKSPACE DATA IS PROPERLY LINKED!\n');
        } else {
            console.log('⚠️  Some workspaces have missing owner data\n');
        }

    } catch (error) {
        console.error('Error:', error);
    } finally {
        await mongoose.disconnect();
        process.exit(0);
    }
};

checkWorkspaceData();
