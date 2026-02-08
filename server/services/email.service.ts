import nodemailer from 'nodemailer';

class EmailService {
    private transporter: nodemailer.Transporter;

    constructor() {
        this.transporter = nodemailer.createTransport({
            host: process.env.SMTP_HOST,
            port: Number(process.env.SMTP_PORT) || 587,
            secure: process.env.SMTP_SECURE === 'true', // true for 465, false for other ports
            auth: {
                user: process.env.SMTP_USER,
                pass: process.env.SMTP_PASS,
            },
        });
    }

    /**
     * Send an email
     * @param to Recipient email
     * @param subject Email subject
     * @param html HTML content of the email
     * @returns Promise<void>
     */
    async sendMail(to: string, subject: string, html: string, options?: { fromName?: string }): Promise<void> {
        try {
            const fromName = options?.fromName || process.env.SMTP_FROM_NAME || 'Orbix';
            const info = await this.transporter.sendMail({
                from: `"${fromName}" <${process.env.SMTP_USER}>`,
                to,
                subject,
                html,
            });

            console.log(`📧 Email sent: ${info.messageId}`);
        } catch (error) {
            console.error('❌ Error sending email:', error);
            throw error;
        }
    }

    /**
     * Verify SMTP connection
     * @returns Promise<boolean>
     */
    async verifyConnection(): Promise<boolean> {
        try {
            await this.transporter.verify();
            console.log('✅ SMTP connection established successfully');
            return true;
        } catch (error) {
            console.error('❌ SMTP connection failed:', error);
            return false;
        }
    }
}

export const emailService = new EmailService();
