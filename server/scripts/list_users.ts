import mongoose from 'mongoose';
import { User } from '../models/User.js';
import { connectDB } from '../db/connection.js';

// Load env if needed (assuming run with tsx which handles .env usually, or manual load)
import dotenv from 'dotenv';
dotenv.config();

const checkUsers = async () => {
    try {
        await connectDB();
        const users = await User.find({});
        console.log(`Found ${users.length} users.`);
        users.forEach(u => console.log(`- ${u.email} (${u.full_name})`));
    } catch (error) {
        console.error('Error:', error);
    } finally {
        await mongoose.disconnect();
    }
};

checkUsers();
