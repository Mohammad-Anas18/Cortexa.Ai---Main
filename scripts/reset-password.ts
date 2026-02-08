
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import dotenv from 'dotenv';
import path from 'path';
import fs from 'fs';

// Load env using the same pattern as our server
dotenv.config({ path: path.resolve(process.cwd(), 'server/.env') });

async function resetPassword() {
    const email = process.argv[2];
    const newPassword = process.argv[3] || 'password123';

    if (!email) {
        console.log('Usage: npx tsx scripts/reset-password.ts <email> [newPassword]');
        process.exit(1);
    }

    try {
        const uri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/cortexa';
        console.log(`Connecting to ${uri}...`);
        await mongoose.connect(uri);

        // Define schema locally to avoid build/import issues in standalone script
        const UserSchema = new mongoose.Schema({
            email: String,
            passwordHash: String
        }, { collection: 'users' });

        const User = mongoose.model('User', UserSchema);

        const user = await User.findOne({ email: email.toLowerCase().trim() });
        if (!user) {
            console.error(`❌ User not found: ${email}`);
            process.exit(1);
        }

        console.log(`Resetting password for: ${email}`);
        const salt = await bcrypt.genSalt(10);
        const hash = await bcrypt.hash(newPassword, salt);

        user.passwordHash = hash;
        await user.save();

        console.log(`✅ Password successfully updated to: ${newPassword}`);

        await mongoose.disconnect();
    } catch (err: any) {
        console.error('❌ Error:', err.message);
        process.exit(1);
    }
}

resetPassword();
