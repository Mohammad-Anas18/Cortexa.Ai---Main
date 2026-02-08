import nodemailer from 'nodemailer';
import { socketClient } from '@/shared/lib/socket';

export interface Notification {
    _id?: string;
    userId: string;
    type: 'task_assigned' | 'mission_created' | 'channel_created' | 'message_mention' | 'task_completed';
    title: string;
    message: string;
    relatedId?: string;
    relatedType?: string;
    read: boolean;
    createdAt: Date;
    actionUrl?: string;
}

export class NotificationService {
    private static transporter = nodemailer.createTransport({
        host: process.env.SMTP_HOST || 'localhost',
        port: parseInt(process.env.SMTP_PORT || '587'),
        secure: process.env.SMTP_SECURE === 'true',
        auth: process.env.SMTP_USER ? {
            user: process.env.SMTP_USER,
            pass: process.env.SMTP_PASSWORD
        } : undefined
    });

    /**
     * Send notification to user
     */
    static async sendNotification(notification: Notification, sendEmail: boolean = false) {
        try {
            // Save to database
            // TODO: Implement database persistence

            // Emit via WebSocket
            socketClient.emit('notification:new', notification);

            // Send email if requested
            if (sendEmail) {
                await this.sendEmailNotification(notification);
            }

            return notification;
        } catch (error) {
            console.error('[NotificationService] Error sending notification:', error);
            throw error;
        }
    }

    /**
     * Send notifications to multiple users
     */
    static async sendBulkNotifications(
        userIds: string[],
        type: Notification['type'],
        title: string,
        message: string,
        options?: {
            relatedId?: string;
            relatedType?: string;
            actionUrl?: string;
            sendEmail?: boolean;
        }
    ) {
        const notifications = userIds.map(userId => ({
            userId,
            type,
            title,
            message,
            relatedId: options?.relatedId,
            relatedType: options?.relatedType,
            actionUrl: options?.actionUrl,
            read: false,
            createdAt: new Date()
        }));

        const results = await Promise.allSettled(
            notifications.map(notif => 
                this.sendNotification(notif, options?.sendEmail)
            )
        );

        return results;
    }

    /**
     * Send task assigned notification
     */
    static async notifyTaskAssignment(
        assigneeId: string,
        taskTitle: string,
        taskId: string,
        assignerName: string,
        priority: string
    ) {
        const priorityEmoji = {
            'P0': '🔴',
            'P1': '🟠',
            'P2': '🟡',
            'P3': '🟢'
        };

        return this.sendNotification({
            userId: assigneeId,
            type: 'task_assigned',
            title: '📋 New Task Assigned',
            message: `${assignerName} assigned you "${taskTitle}" (${priorityEmoji[priority as keyof typeof priorityEmoji] || '•'} ${priority})`,
            relatedId: taskId,
            relatedType: 'task',
            read: false,
            createdAt: new Date(),
            actionUrl: `/tasks/${taskId}`
        }, true);
    }

    /**
     * Send mission created notification
     */
    static async notifyMissionCreation(
        teamMemberIds: string[],
        missionTitle: string,
        missionId: string,
        creatorName: string,
        channelId: string
    ) {
        return this.sendBulkNotifications(
            teamMemberIds,
            'mission_created',
            '🚀 New Mission Created',
            `${creatorName} created mission "${missionTitle}" and added you to the team`,
            {
                relatedId: missionId,
                relatedType: 'mission',
                actionUrl: `/missions/${missionId}`,
                sendEmail: true
            }
        );
    }

    /**
     * Send channel created notification
     */
    static async notifyChannelCreation(
        userIds: string[],
        channelName: string,
        channelId: string,
        creatorName: string
    ) {
        return this.sendBulkNotifications(
            userIds,
            'channel_created',
            '💬 New Channel Created',
            `${creatorName} created "#${channelName}" and added you`,
            {
                relatedId: channelId,
                relatedType: 'channel',
                actionUrl: `/chat/${channelId}`,
                sendEmail: false
            }
        );
    }

    /**
     * Send mention notification
     */
    static async notifyMention(
        mentionedUserId: string,
        mentionerName: string,
        messageContent: string,
        conversationId: string,
        conversationName: string
    ) {
        return this.sendNotification({
            userId: mentionedUserId,
            type: 'message_mention',
            title: '👋 You were mentioned',
            message: `${mentionerName} mentioned you in ${conversationName}`,
            relatedId: conversationId,
            relatedType: 'message',
            read: false,
            createdAt: new Date(),
            actionUrl: `/chat/${conversationId}`
        }, false);
    }

    /**
     * Send task completed notification
     */
    static async notifyTaskCompletion(
        userIds: string[],
        taskTitle: string,
        taskId: string,
        completedBy: string
    ) {
        return this.sendBulkNotifications(
            userIds,
            'task_completed',
            '✅ Task Completed',
            `${completedBy} completed "${taskTitle}"`,
            {
                relatedId: taskId,
                relatedType: 'task',
                actionUrl: `/tasks/${taskId}`,
                sendEmail: false
            }
        );
    }

    /**
     * Send email notification
     */
    private static async sendEmailNotification(notification: Notification) {
        try {
            // TODO: Fetch user email from database
            // const user = await User.findById(notification.userId);

            // if (!user?.email) return;

            // const mailOptions = {
            //     from: process.env.SMTP_FROM,
            //     to: user.email,
            //     subject: notification.title,
            //     html: this.getEmailTemplate(notification)
            // };

            // await this.transporter.sendMail(mailOptions);
        } catch (error) {
            console.error('[NotificationService] Email sending failed:', error);
        }
    }

    /**
     * Get email template
     */
    private static getEmailTemplate(notification: Notification): string {
        return `
            <!DOCTYPE html>
            <html>
            <head>
                <style>
                    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, sans-serif; }
                    .container { max-width: 600px; margin: 0 auto; padding: 20px; }
                    .header { background: linear-gradient(135deg, #3b82f6 0%, #06b6d4 100%); color: white; padding: 20px; border-radius: 8px; }
                    .content { padding: 20px; background: #f8fafc; border-radius: 8px; margin-top: 20px; }
                    .action-button { display: inline-block; background: #3b82f6; color: white; padding: 10px 20px; border-radius: 6px; text-decoration: none; margin-top: 15px; }
                    .footer { color: #64748b; font-size: 12px; margin-top: 20px; }
                </style>
            </head>
            <body>
                <div class="container">
                    <div class="header">
                        <h1>${notification.title}</h1>
                    </div>
                    <div class="content">
                        <p>${notification.message}</p>
                        ${
                            notification.actionUrl
                                ? `<a href="${process.env.APP_URL}${notification.actionUrl}" class="action-button">View Details</a>`
                                : ''
                        }
                    </div>
                    <div class="footer">
                        <p>This is an automated notification. Please do not reply to this email.</p>
                    </div>
                </div>
            </body>
            </html>
        `;
    }

    /**
     * Get unread notifications count
     */
    static async getUnreadCount(userId: string): Promise<number> {
        // TODO: Implement database query
        return 0;
    }

    /**
     * Mark notification as read
     */
    static async markAsRead(notificationId: string) {
        // TODO: Implement database update
    }

    /**
     * Mark all notifications as read
     */
    static async markAllAsRead(userId: string) {
        // TODO: Implement database update
    }

    /**
     * Delete notification
     */
    static async deleteNotification(notificationId: string) {
        // TODO: Implement database delete
    }
}
