import { Request, Response } from 'express';
import { Invite } from '../models/Invite.js';
import { User } from '../models/User.js';
import { OrganizationAccount } from '../models/OrganizationAccount.js';
import { Workspace } from '../models/Workspace.js';
import { ProjectMember } from '../models/ProjectMember.js';
import { generateToken } from '../middleware/auth.js';
import { emailService } from '../services/email.service.js';
import crypto from 'crypto';
import bcrypt from 'bcryptjs';

export class InviteController {

  /**
   * Helper to generate a temporary workspace password
   * Format: username@random3
   */
  private static generateTemporaryPassword(email: string): string {
    const username = email.split('@')[0];
    const randomDigits = Math.floor(100 + Math.random() * 900); // 3 digits
    return `${username}@${randomDigits}`;
  }

  /**
   * Email validation helper
   */
  private static extractedEmail(email: any): boolean {
    const re = /\S+@\S+\.\S+/;
    return re.test(email);
  }

  /**
   * Create a new invite and send an email (Professional Domain)
   */
  static async create(req: Request, res: Response) {
    try {
      let {
        email,
        invitedRole,
        invitedSpecialization,
        squad,
        workspaceId,
        orgId
      } = req.body;

      // If orgId is missing but we have workspaceId, try to find orgId from Workspace
      let project = null;
      if (workspaceId) {
        project = await Workspace.findOne({ workspace_id: workspaceId });
        if (project && !orgId) {
          orgId = project.org_ref;
        }
      }

      if (!orgId) {
        return res.status(400).json({ message: 'Organization ID is required' });
      }

      const invitedBy = (req.user as any)?._id;

      if (!InviteController.extractedEmail(email)) {
        return res.status(400).json({ message: 'Valid email is required' });
      }

      const organization = await OrganizationAccount.findById(orgId);
      if (workspaceId && !project) {
        project = await Workspace.findOne({ workspace_id: workspaceId });
      }

      const orgName = organization?.org_name || 'Cortexa Organization';
      const projectName = project?.project_name;
      const senderName = `${orgName} (via Cortexa)`;

      let code: string;
      let temporaryPassword = InviteController.generateTemporaryPassword(email);

      let invite = await Invite.findOne({
        email,
        status: 'pending',
        orgId
      });

      if (invite) {
        const expiresAt = new Date();
        expiresAt.setDate(expiresAt.getDate() + 7);
        invite.expiresAt = expiresAt;
        invite.invitedBy = invitedBy;
        code = invite.code;
        if (!invite.temporaryPassword) {
          invite.temporaryPassword = temporaryPassword;
        } else {
          temporaryPassword = invite.temporaryPassword;
        }
        await invite.save();
      } else {
        code = crypto.randomBytes(16).toString('hex').toUpperCase();
        const expiresAt = new Date();
        expiresAt.setDate(expiresAt.getDate() + 7);

        invite = await Invite.create({
          email,
          role: invitedRole,
          skills: invitedSpecialization ? [invitedSpecialization] : [],
          squad: squad || undefined,
          orgId,
          projectId: project?._id || undefined,
          status: 'pending',
          code,
          temporaryPassword,
          expiresAt,
          invitedBy
        });
      }

      const inviteLink = `${process.env.FRONTEND_URL?.split(',')[0]}/join-workspace?code=${code}`;

      const htmlContent = `
        <!DOCTYPE html>
        <html>
        <head>
          <link href="https://fonts.googleapis.com/css2?family=Outfit:wght@400;500;600;700&display=swap" rel="stylesheet">
          <style>
            body { font-family: 'Outfit', -apple-system, sans-serif; background-color: #020617; color: #f8fafc; margin: 0; padding: 0; }
            .container { max-width: 600px; margin: 40px auto; background-color: #0f172a; border-radius: 28px; overflow: hidden; border: 1px solid #1e293b; box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.5); }
            .header { background: radial-gradient(circle at top right, #3730a3, #0f172a); padding: 56px 40px; text-align: left; }
            .logo { font-size: 26px; font-weight: 800; color: #fff; letter-spacing: -1px; text-decoration: none; }
            .brand-badge { display: inline-block; background: rgba(255, 255, 255, 0.05); border: 1px solid rgba(255, 255, 255, 0.1); padding: 6px 14px; border-radius: 8px; font-size: 10px; font-weight: 700; text-transform: uppercase; color: #818cf8; margin-top: 16px; letter-spacing: 1px; }
            .content { padding: 48px 40px; }
            .greeting { font-size: 24px; font-weight: 600; margin-bottom: 24px; color: #fff; }
            .message { line-height: 1.8; margin-bottom: 32px; color: #94a3b8; font-size: 16px; }
            
            /* Elite Card System */
            .card { background-color: #1e293b; border-radius: 20px; padding: 32px; margin-bottom: 32px; border: 1px solid #334155; }
            .card-header { font-size: 11px; font-weight: 700; color: #6366f1; text-transform: uppercase; letter-spacing: 2px; margin-bottom: 24px; }
            .row { display: flex; justify-content: space-between; align-items: center; padding: 14px 0; border-bottom: 1px dotted #334155; }
            .row:last-child { border-bottom: none; }
            .label { color: #64748b; font-size: 14px; }
            .value { color: #f1f5f9; font-weight: 600; font-size: 15px; text-align: right; }
            .highlight { color: #10b981; font-family: 'Courier New', monospace; font-size: 17px; }

            .identity-card { background: linear-gradient(135deg, rgba(79, 70, 229, 0.05) 0%, rgba(124, 58, 237, 0.05) 100%); border: 1px dashed rgba(99, 102, 241, 0.3); border-radius: 20px; padding: 36px; text-align: center; margin-bottom: 32px; }
            .identity-subtitle { color: #818cf8; font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 2.5px; margin-bottom: 14px; }
            .identity-email { color: #c7d2fe; font-size: 20px; font-weight: 600; letter-spacing: 0.5px; }

            .button-host { text-align: center; margin: 40px 0 20px 0; }
            .btn { 
              display: inline-block; 
              background: linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%); 
              color: #ffffff !important; 
              text-decoration: none; 
              padding: 18px 56px; 
              border-radius: 16px; 
              font-weight: 700; 
              font-size: 16px;
              box-shadow: 0 15px 35px -10px rgba(99, 102, 241, 0.6);
              transition: all 0.3s ease;
            }
            
            .footer-box { background-color: #020617; padding: 40px; text-align: center; font-size: 13px; color: #475569; border-top: 1px solid #1e293b; }
            .note { background: rgba(99, 102, 241, 0.05); border-left: 2px solid #6366f1; padding: 24px; margin: 32px 0; color: #cbd5e1; font-style: italic; border-radius: 0 12px 12px 0; font-size: 15px; line-height: 1.7; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <div class="logo">Cortexa</div>
              <div class="brand-badge">Neural Intelligence Platform</div>
            </div>
            <div class="content">
              <div class="greeting">⚡ Protocol Initialization Ready</div>
              <div class="message">
                Greetings, Specialist. You have been selected to join the <strong>${orgName}</strong> neural network. Your integration sequence for <strong>${projectName || 'Main Control'}</strong> is ready for activation.
              </div>
              
              <div class="card">
                <div class="card-header">�️ Tactical Parameters</div>
                <div class="row">
                  <span class="label">Organization</span>
                  <span class="value">${orgName}</span>
                </div>
                ${projectName ? `
                <div class="row">
                  <span class="label">Target Module</span>
                  <span class="value">${projectName}</span>
                </div>
                ` : ''}
                ${invitedSpecialization ? `
                <div class="row">
                  <span class="label">Designation</span>
                  <span class="value">${invitedSpecialization}</span>
                </div>
                ` : ''}

              </div>
    
              <div class="identity-card">
                <div class="identity-subtitle">Neural Identity Signature</div>
                <div class="identity-email">${email}</div>
              </div>
    
              <div class="button-host">
                <a href="${inviteLink}" class="btn">Initialize Interface</a>
              </div>
    
              <div class="message" style="margin-top: 40px; font-size: 13px; text-align: center; color: #475569;">
                Orbital decay in 7 days. Secured AES-256 transmission.
              </div>
            </div>
            <div class="footer-box">
              <p>Directed signal intended for recipient. Purge if received in error.</p>
              <p style="margin-top: 20px;">&copy; ${new Date().getFullYear()} Cortexa Intelligence Labs. All signals secured.</p>
            </div>
          </div>
        </body>
        </html>
      `;

      await emailService.sendMail(
        email,
        `Invitation to join ${orgName} on Cortexa`,
        htmlContent,
        { fromName: senderName }
      );

      res.status(201).json({
        message: 'Invite sent successfully',
        invite: {
          _id: invite._id,
          email: invite.email,
          status: invite.status
        }
      });

    } catch (error) {
      console.error('Error creating invite:', error);
      res.status(500).json({ message: 'Failed to create invite' });
    }
  }

  /**
   * Create a simple invite code for a workspace (Legacy/Simple Flow)
   */
  static async createForWorkspace(req: Request, res: Response) {
    try {
      const { workspaceId } = req.params;
      const invitedBy = (req.user as any)?._id;

      const workspace = await Workspace.findOne({ workspace_id: workspaceId });
      if (!workspace) {
        return res.status(404).json({ message: 'Workspace not found' });
      }

      const orgId = workspace.org_ref;
      const code = crypto.randomBytes(16).toString('hex');
      const expiresAt = new Date();
      expiresAt.setDate(expiresAt.getDate() + 30); // 30 days validity

      const invite = await Invite.create({
        role: 'crew',
        orgId,
        projectId: workspace._id,
        workspaceId,
        status: 'pending',
        code,
        expiresAt,
        invitedBy
      });

      res.status(201).json({
        invite: {
          _id: invite._id,
          code: invite.code,
          expiresAt: invite.expiresAt
        }
      });
    } catch (error) {
      console.error('Error creating workspace invite:', error);
      res.status(500).json({ message: 'Failed to create invite' });
    }
  }

  /**
   * Accept an invitation (Advanced)
   */
  static async accept(req: Request, res: Response) {
    try {
      const { id } = req.params;
      const invite = await Invite.findById(id);

      if (!invite) {
        return res.status(404).json({ message: 'Invitation not found' });
      }

      if (invite.status !== 'pending') {
        return res.status(400).json({ message: `Invitation is already ${invite.status}` });
      }

      if (invite.expiresAt && invite.expiresAt < new Date()) {
        invite.status = 'expired';
        await invite.save();
        return res.status(400).json({ message: 'Invitation has expired' });
      }

      const workspace = await Workspace.findById(invite.projectId);
      if (!workspace) return res.status(404).json({ message: 'Workspace reference lost' });

      const newMember = new ProjectMember({
        workspace_id: workspace.workspace_id,
        workspace_ref: workspace._id,
        email: invite.email,
        role: invite.role,
        skills_matrix: invite.skills,
        squad_name: invite.squad,
        password_hash: invite.temporaryPassword ? await bcrypt.hash(invite.temporaryPassword, 10) : 'PENDING_INITIALIZATION'
      });

      await newMember.save();

      invite.status = 'accepted';
      await invite.save();

      res.json({
        message: 'Invitation accepted',
        workspace: {
          id: workspace.workspace_id,
          name: workspace.project_name
        }
      });
    } catch (error) {
      console.error('Accept invite error:', error);
      res.status(500).json({ message: 'Failed to accept invitation' });
    }
  }

  /**
   * Join workspace by tactical code
   */
  static async joinByCode(req: Request, res: Response) {
    try {
      const { code, email } = req.body;
      const normalizedCode = (code as string).trim().toUpperCase();
      const invite = await Invite.findOne({ code: normalizedCode, status: 'pending' });

      if (!invite) {
        return res.status(404).json({ message: 'Invalid or expired tactical code' });
      }

      if (email && invite.email) {
        const originalEmail = invite.email.toLowerCase();
        const providedEmail = email.toLowerCase();
        let matches = originalEmail === providedEmail;

        if (!matches) {
          const workspace = await Workspace.findById(invite.projectId);
          if (workspace) {
            const org = await OrganizationAccount.findById(workspace.org_ref);
            const orgName = org?.org_name || 'Cortexa';
            const projectName = workspace.project_name;
            const username = originalEmail.split('@')[0];
            let domain = 'cortexa.in';
            if (workspace.ownerType === 'USER') {
              domain = (projectName || 'workspace').toLowerCase().replace(/[^a-z0-9]/g, '') + '.in';
            } else {
              domain = orgName.toLowerCase().replace(/[^a-z0-9]/g, '') + '.in';
            }
            const expectedIdentity = `${username}@${domain}`;
            if (providedEmail === expectedIdentity) {
              matches = true;
            }
          }
        }

        if (!matches) {
          return res.status(403).json({ message: 'The provided identity does not match the tactical code signature.' });
        }
      }

      const workspace = await Workspace.findById(invite.projectId);
      if (!workspace) return res.status(404).json({ message: 'Neural target not found' });

      const existingMember = await ProjectMember.findOne({
        workspace_id: workspace.workspace_id,
        email: invite.email || email
      });

      if (existingMember) {
        return res.status(400).json({ message: 'Neural link already established' });
      }

      const newMember = new ProjectMember({
        workspace_id: workspace.workspace_id,
        workspace_ref: workspace._id,
        email: invite.email || email,
        role: invite.role,
        skills_matrix: invite.skills,
        squad_name: invite.squad,
        password_hash: (req.body.password) ? await bcrypt.hash(req.body.password, 10) : (invite.temporaryPassword ? await bcrypt.hash(invite.temporaryPassword, 10) : 'PENDING_INITIALIZATION')
      });

      await newMember.save();

      invite.status = 'accepted';
      await invite.save();

      const token = generateToken(newMember._id.toString());

      res.json({
        message: 'Neural handshake complete',
        token,
        user: {
          _id: newMember._id,
          email: newMember.email,
          role: newMember.role,
          workspace_id: newMember.workspace_id
        },
        workspace: {
          id: workspace.workspace_id,
          name: workspace.project_name
        }
      });
    } catch (error) {
      console.error('Join by code error:', error);
      res.status(500).json({ message: 'Failed to process handshake' });
    }
  }

  /**
   * List all invites for a workspace
   */
  static async listByWorkspace(req: Request, res: Response) {
    try {
      const { workspaceId } = req.params;
      const invites = await Invite.find({ workspaceId })
        .sort({ createdAt: -1 })
        .lean();
      res.json({ invites });
    } catch (error: any) {
      console.error('Error listing invites:', error);
      res.status(500).json({ error: error.message });
    }
  }

  /**
   * Bulk invite multiple emails at once
   */
  static async bulkInvite(req: Request, res: Response) {
    try {
      const { workspaceId } = req.params;
      const { emails, role, specialization, squad, customMessage, orgId } = req.body;
      const invitedBy = (req.user as any)?._id;

      if (!emails || !Array.isArray(emails) || emails.length === 0) {
        return res.status(400).json({ message: 'Emails array is required' });
      }

      const workspace = await Workspace.findOne({ workspace_id: workspaceId });
      if (!workspace) {
        return res.status(404).json({ message: 'Workspace not found' });
      }

      const organization = await OrganizationAccount.findById(orgId || workspace.org_ref);
      const orgName = organization?.org_name || 'Cortexa Organization';
      const projectName = workspace?.project_name;
      const senderName = `${orgName} (via Cortexa)`;
      const results = { sent: 0, failed: 0, invites: [] as any[] };

      for (const email of emails) {
        try {
          const trimmedEmail = email.trim().toLowerCase();
          let invite = await Invite.findOne({
            email: trimmedEmail,
            status: 'pending',
            orgId: orgId || workspace.org_ref
          });

          const code = invite?.code || crypto.randomBytes(16).toString('hex').toUpperCase();
          let temporaryPassword = invite?.temporaryPassword || InviteController.generateTemporaryPassword(trimmedEmail);
          const expiresAt = new Date();
          expiresAt.setDate(expiresAt.getDate() + 7);

          if (invite) {
            invite.expiresAt = expiresAt;
            invite.invitedBy = invitedBy;
            if (specialization) invite.skills = [specialization];
            if (squad) invite.squad = squad;
            if (!invite.temporaryPassword) invite.temporaryPassword = temporaryPassword;
            await invite.save();
          } else {
            invite = await Invite.create({
              email: trimmedEmail,
              role: role || 'crew',
              skills: specialization ? [specialization] : [],
              squad: squad || undefined,
              orgId: orgId || workspace.org_ref,
              projectId: workspace._id,
              workspaceId,
              status: 'pending',
              code,
              temporaryPassword,
              expiresAt,
              invitedBy
            });
          }

          const inviteLink = `${process.env.FRONTEND_URL?.split(',')[0]}/join-workspace?code=${code}`;

          const username = trimmedEmail.split('@')[0];
          let domain = 'cortexa.in';
          if (workspace.ownerType === 'USER') {
            domain = (projectName || 'workspace').toLowerCase().replace(/[^a-z0-9]/g, '') + '.in';
          } else {
            domain = orgName.toLowerCase().replace(/[^a-z0-9]/g, '') + '.in';
          }
          const workspaceEmailId = `${username}@${domain}`;

          const htmlContent = `
            <!DOCTYPE html>
            <html>
            <head>
              <link href="https://fonts.googleapis.com/css2?family=Outfit:wght@400;500;600;700&display=swap" rel="stylesheet">
              <style>
                body { font-family: 'Outfit', -apple-system, sans-serif; background-color: #020617; color: #f8fafc; margin: 0; padding: 0; }
                .container { max-width: 600px; margin: 40px auto; background-color: #0f172a; border-radius: 28px; overflow: hidden; border: 1px solid #1e293b; box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.5); }
                .header { background: radial-gradient(circle at top right, #3730a3, #0f172a); padding: 56px 40px; text-align: left; }
                .logo { font-size: 26px; font-weight: 800; color: #fff; letter-spacing: -1px; text-decoration: none; }
                .brand-badge { display: inline-block; background: rgba(255, 255, 255, 0.05); border: 1px solid rgba(255, 255, 255, 0.1); padding: 6px 14px; border-radius: 8px; font-size: 10px; font-weight: 700; text-transform: uppercase; color: #818cf8; margin-top: 16px; letter-spacing: 1px; }
                .content { padding: 48px 40px; }
                .greeting { font-size: 24px; font-weight: 600; margin-bottom: 24px; color: #fff; }
                .message { line-height: 1.8; margin-bottom: 32px; color: #94a3b8; font-size: 16px; }
                
                /* Elite Card System */
                .card { background-color: #1e293b; border-radius: 20px; padding: 32px; margin-bottom: 32px; border: 1px solid #334155; }
                .card-header { font-size: 11px; font-weight: 700; color: #6366f1; text-transform: uppercase; letter-spacing: 2px; margin-bottom: 24px; }
                .row { display: flex; justify-content: space-between; align-items: center; padding: 14px 0; border-bottom: 1px dotted #334155; }
                .row:last-child { border-bottom: none; }
                .label { color: #64748b; font-size: 14px; }
                .value { color: #f1f5f9; font-weight: 600; font-size: 15px; text-align: right; }
                .highlight { color: #10b981; font-family: 'Courier New', monospace; font-size: 17px; }

                .identity-card { background: linear-gradient(135deg, rgba(79, 70, 229, 0.05) 0%, rgba(124, 58, 237, 0.05) 100%); border: 1px dashed rgba(99, 102, 241, 0.3); border-radius: 20px; padding: 36px; text-align: center; margin-bottom: 32px; }
                .identity-subtitle { color: #818cf8; font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 2.5px; margin-bottom: 14px; }
                .identity-email { color: #c7d2fe; font-size: 20px; font-weight: 600; letter-spacing: 0.5px; }

                .button-host { text-align: center; margin: 40px 0 20px 0; }
                .btn { 
                  display: inline-block; 
                  background: linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%); 
                  color: #ffffff !important; 
                  text-decoration: none; 
                  padding: 18px 56px; 
                  border-radius: 16px; 
                  font-weight: 700; 
                  font-size: 16px;
                  box-shadow: 0 15px 35px -10px rgba(99, 102, 241, 0.6);
                  transition: all 0.3s ease;
                }
                
                .footer-box { background-color: #020617; padding: 40px; text-align: center; font-size: 13px; color: #475569; border-top: 1px solid #1e293b; }
                .note { background: rgba(99, 102, 241, 0.05); border-left: 2px solid #6366f1; padding: 24px; margin: 32px 0; color: #cbd5e1; font-style: italic; border-radius: 0 12px 12px 0; font-size: 15px; line-height: 1.7; }
              </style>
            </head>
            <body>
              <div class="container">
                <div class="header">
                  <div class="logo">Cortexa</div>
                  <div class="brand-badge">Neural Intelligence Platform</div>
                </div>
                <div class="content">
                  <div class="greeting">⚡ Protocol Initialization Ready</div>
                  <div class="message">
                    Greetings, Specialist. You have been selected to join the <strong>${orgName}</strong> neural network. Your integration sequence for <strong>${projectName || 'Main Control'}</strong> is ready for activation.
                  </div>
                  
                  ${customMessage ? `<div class="note">"${customMessage}"</div>` : ''}
                  
                  <div class="card">
                    <div class="card-header">🛰️ Tactical Parameters</div>
                    <div class="row">
                      <span class="label">Organization</span>
                      <span class="value">${orgName}</span>
                    </div>
                    ${projectName ? `
                    <div class="row">
                      <span class="label">Target Module</span>
                      <span class="value">${projectName}</span>
                    </div>
                    ` : ''}
                    ${specialization ? `
                    <div class="row">
                      <span class="label">Designation</span>
                      <span class="value">${specialization}</span>
                    </div>
                    ` : ''}

                  </div>
        
                  <div class="identity-card">
                    <div class="identity-subtitle">Neural Identity Signature</div>
                    <div class="identity-email">${workspaceEmailId}</div>
                  </div>
        
                  <div class="button-host">
                    <a href="${inviteLink}" class="btn">Initialize Interface</a>
                  </div>
        
                  <div class="message" style="margin-top: 40px; font-size: 13px; text-align: center; color: #475569;">
                    Orbital decay in 7 days. Secured AES-256 transmission.
                  </div>
                </div>
                <div class="footer-box">
                  <p>Directed signal intended for recipient. Purge if received in error.</p>
                  <p style="margin-top: 20px;">&copy; ${new Date().getFullYear()} Cortexa Intelligence Labs. All signals secured.</p>
                </div>
              </div>
            </body>
            </html>
          `;

          await emailService.sendMail(
            trimmedEmail,
            `Invitation to join ${orgName} on Cortexa`,
            htmlContent,
            { fromName: senderName }
          );

          results.sent++;
          results.invites.push({
            _id: invite._id,
            email: invite.email,
            code: invite.code,
            status: invite.status
          });

        } catch (emailError) {
          console.error(`Failed to send invite to ${email}:`, emailError);
          results.failed++;
        }
      }

      res.status(201).json({
        success: true,
        sent: results.sent,
        failed: results.failed,
        invites: results.invites
      });

    } catch (error) {
      console.error('Bulk invite error:', error);
      res.status(500).json({ message: 'Failed to process bulk invites' });
    }
  }
}
