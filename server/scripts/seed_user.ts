import '../env.js';
import mongoose from 'mongoose';
import { User } from '../models/User.js';
import { OrganizationAccount } from '../models/OrganizationAccount.js';
import { connectDB } from '../db/connection.js';
import bcrypt from 'bcryptjs';

const seedUser = async () => {
    try {
        await connectDB();

        const email = process.env.SMTP_USER || 'admin@example.com';
        console.log(`Checking for Admin: ${email}`);

        let admin = await OrganizationAccount.findOne({ admin_email: email });
        if (admin) {
            console.log('✅ Admin already exists.');
        } else {
            console.log('Creating Admin Account...');
            const passwordHash = await bcrypt.hash('password123', 10);
            admin = new OrganizationAccount({
                org_name: "Genesis Headquarters",
                admin_email: email,
                password_hash: passwordHash,
                admin_role: 'Founder',
                industry: 'Artificial Intelligence',
                size: '1-10',
                country: 'Global'
            });
            await admin.save();
            console.log('✅ Admin Account created.');
        }

        console.log(`Admin ID: ${admin._id}`);
        console.log('Password: password123');

    } catch (error) {
        console.error('❌ Seed failed:', error);
    } finally {
        await mongoose.disconnect();
    }
};

seedUser();
