
import mongoose from 'mongoose';
import dotenv from 'dotenv';
import path from 'path';
import fs from 'fs';

dotenv.config({ path: path.resolve(process.cwd(), 'server/.env') });

const userSchema = new mongoose.Schema({
    name: String,
    email: String,
    passwordHash: String
}, { strict: false });

async function checkDatabase(dbName: string) {
    let output = '';
    let conn;
    try {
        const baseUri = 'mongodb://127.0.0.1:27017/';
        const uri = baseUri + dbName;
        output += `\n--- Checking Database: ${dbName} ---\n`;
        conn = await mongoose.createConnection(uri).asPromise();

        const User = conn.model('User', userSchema, 'users');
        const users = await User.find({});

        if (users.length === 0) {
            output += 'No users found.\n';
        } else {
            users.forEach(u => {
                output += `User: ${u.name} | Email: ${u.email} | Hash: ${u.passwordHash ? 'Present' : 'Missing'}\n`;
            });
        }

        await conn.close();
    } catch (err: any) {
        output += `Error checking ${dbName}: ${err.message}\n`;
        if (conn) await conn.close();
    }
    return output;
}

async function run() {
    let finalLog = 'DATABASE DIAGNOSTIC LOG\n';
    finalLog += await checkDatabase('cortexa');
    finalLog += await checkDatabase('cortexa1');

    fs.writeFileSync('scripts/db-diagnostic.log', finalLog, 'utf8');
    console.log('Diagnostic log written to scripts/db-diagnostic.log');
    process.exit(0);
}

run();
