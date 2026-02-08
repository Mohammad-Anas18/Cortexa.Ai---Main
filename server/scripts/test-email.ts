import '../env.js'; // Ensure env vars are loaded
import { emailService } from '../services/email.service.js';

const runTest = async () => {
    console.log('🧪 Starting Email Service Test...');
    try {
        const isConnected = await emailService.verifyConnection();
        if (!isConnected) {
            console.error('❌ Failed to verify SMTP connection. Check credentials.');
            process.exit(1);
        }

        const recipient = process.env.SMTP_USER || 'test@example.com';
        console.log(`📧 Sending test email to: ${recipient}`);

        await emailService.sendMail(
            recipient,
            'Orbix Test Email',
            '<h1>Orbix Email Service</h1><p>This is a test email from your local server configuration.</p>'
        );

        console.log('✅ Test completed successfully!');
        process.exit(0);
    } catch (error) {
        console.error('❌ Test failed:', error);
        process.exit(1);
    }
};

runTest();
