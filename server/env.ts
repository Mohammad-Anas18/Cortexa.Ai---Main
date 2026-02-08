import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load .env from the server folder
const envPath = path.resolve(__dirname, '.env');
const result = dotenv.config({ path: envPath });

console.log('--- Environment Loading Debug ---');
console.log('Directory:', __dirname);
console.log('Loading .env from:', envPath);
if (result.error) {
    console.error('❌ Failed to load .env:', result.error.message);
} else {
    console.log('✅ .env loaded successfully');
}
console.log('GOOGLE_CLIENT_ID:', process.env.GOOGLE_CLIENT_ID ? 'Set (masked)' : 'NOT SET');
console.log('---------------------------------');
