import mongoose from 'mongoose';
import { User, IUser } from '../server/models/User.js';
import { OrganizationAccount, IOrganizationAccount } from '../server/models/OrganizationAccount.js';
import dotenv from 'dotenv';
import path from 'path';

dotenv.config({ path: path.join(process.cwd(), '.env') });
dotenv.config({ path: path.join(process.cwd(), 'server', '.env') });

const checkResidency = async () => {
    try {
        const mongoUri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/cortexa';
        await mongoose.connect(mongoUri);
        console.log('Connected to DB:', mongoUri);

        const users = await User.find({});
        console.log(`\nFound ${users.length} documents in 'users' collection (Identity Layer):`);
        users.forEach((u: IUser) => {
            console.log(`- ID: ${u.user_id}, Name: ${u.full_name}, Email: ${u.email}, Provider: ${u.auth_provider}`);
        });

        const orgs = await OrganizationAccount.find({});
        console.log(`\nFound ${orgs.length} documents in 'organization_accounts' collection (Company Layer):`);
        orgs.forEach((o: IOrganizationAccount) => {
            console.log(`- Org: ${o.org_name}, Admin Email: ${o.admin_email}`);
        });

        await mongoose.disconnect();
    } catch (err) {
        console.error('Error during residency check:', err);
    }
};

checkResidency();
