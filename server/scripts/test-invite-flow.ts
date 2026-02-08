import '../env.js';
import mongoose from 'mongoose';
import { InviteController } from '../controllers/invite.controller.js';
import { User } from '../models/User.js';
import { Invite } from '../models/Invite.js';
import { connectDB } from '../db/connection.js';

// Mock Express Request and Response
const mockRequest = (body: any, user: any) => ({
    body,
    user,
} as any);

const mockResponse = () => {
    const res: any = {};
    res.status = (code: number) => {
        res.statusCode = code;
        return res;
    };
    res.json = (data: any) => {
        res.data = data;
        return res;
    };
    return res;
};

const runTest = async () => {
    console.log('🧪 Starting Invite Controller Test...');
    try {
        await connectDB();

        // 1. Find or create a mock user acting as the inviter
        let inviter = await User.findOne({ email: process.env.SMTP_USER });
        if (!inviter) {
            // Create a dummy user if not found (unlikely if seeded, but robust)
            console.log('Creating temporary test user...');
            inviter = await User.create({
                email: process.env.SMTP_USER,
                password: 'password123', // Encrypt if actual model has hooks
                firstName: 'Test',
                lastName: 'Admin',
                role: 'admin'
            });
        }

        console.log(`👤 Inviter: ${inviter.email} (${inviter._id})`);

        // 2. Define invite payload
        const inviteEmail = 'test-invitee@example.com';
        // Use the real user email to verify the fix and delivery
        const targetEmail = 'krispatel123451@gmail.com';

        const req = mockRequest({
            email: targetEmail,
            invitedRole: 'crew',
            invitedSpecialization: 'frontend',
            workspaceId: new mongoose.Types.ObjectId(), // Random ID
            orgId: new mongoose.Types.ObjectId() // Random ID
        }, inviter);

        const res = mockResponse();

        // 3. Call Controller
        console.log(`📨 Sending invite to ${targetEmail}...`);
        await InviteController.create(req, res);

        // 4. Verify Result
        if (res.statusCode === 201) {
            console.log('✅ Invite created successfully!');
            console.log('Response:', res.data);

            // Verify DB
            const savedInvite = await Invite.findById(res.data.invite._id);
            if (savedInvite) {
                console.log('✅ Invite found in database.');
                console.log(`   Code: ${savedInvite.code}`);
                console.log(`   Status: ${savedInvite.status}`);
            } else {
                console.error('❌ Invite NOT found in database.');
            }

        } else {
            console.error(`❌ Controller failed with status ${res.statusCode}`);
            console.error('Response:', res.data);
        }

    } catch (error) {
        console.error('❌ Test failed:', error);
    } finally {
        await mongoose.disconnect();
        process.exit(0);
    }
};

runTest();
