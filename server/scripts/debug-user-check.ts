import '../env.js';
import mongoose from 'mongoose';
import { User } from '../models/User.js';
import { connectDB } from '../db/connection.js';

const checkUser = async () => {
    try {
        await connectDB();
        const email = 'krispatel123451@gmail.com'; // The email from the screenshot
        const user = await User.findOne({ email });

        if (user) {
            console.log(`✅ User found: ${user.email} (ID: ${user._id})`);
            console.log(`This confirms why the invite failed - the controller currently blocks existing users.`);
        } else {
            console.log(`❌ User not found for email: ${email}`);
        }
    } catch (error) {
        console.error('Error checking user:', error);
    } finally {
        await mongoose.disconnect();
        process.exit(0);
    }
};

checkUser();
