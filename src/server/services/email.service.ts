import nodemailer from 'nodemailer';

export interface EmailOptions {
  to: string;
  subject: string;
  text?: string;
  html?: string;
}

export class EmailService {
  private static getTransporter() {
    const provider = process.env.EMAIL_PROVIDER || 'smtp';
    const apiKey = process.env.EMAIL_PROVIDER_API_KEY;
    const fromEmail = process.env.EMAIL_FROM || 'noreply@wovenbanaras.com';

    if (provider === 'smtp' && process.env.SMTP_HOST) {
      return nodemailer.createTransport({
        host: process.env.SMTP_HOST,
        port: Number(process.env.SMTP_PORT || 587),
        secure: process.env.SMTP_SECURE === 'true',
        auth: {
          user: process.env.SMTP_USER,
          pass: process.env.SMTP_PASS || apiKey,
        },
      });
    }

    // Default development fallback
    return null;
  }

  static async sendEmail(options: EmailOptions): Promise<boolean> {
    const from = process.env.EMAIL_FROM || 'Woven Banaras <noreply@wovenbanaras.com>';
    const transporter = this.getTransporter();

    if (!transporter) {
      const err: any = new Error('Email delivery provider (SMTP) is not configured on the server.');
      err.statusCode = 503;
      err.code = 'EMAIL_PROVIDER_NOT_CONFIGURED';
      throw err;
    }

    await transporter.sendMail({
      from,
      to: options.to,
      subject: options.subject,
      text: options.text,
      html: options.html,
    });
    return true;
  }

  static async sendOTP(email: string, code: string, purpose: string = 'Verification') {
    const subject = `Your ${purpose} Code - Woven Banaras`;
    const text = `Your verification code for Woven Banaras is: ${code}. This code expires in 10 minutes.`;
    const html = `
      <div style="font-family: serif; padding: 20px; color: #1c1917; max-width: 500px; margin: 0 auto; border: 1px solid #e7e5e4;">
        <h2 style="color: #991b1b; text-align: center;">Woven Banaras</h2>
        <p style="font-size: 16px;">Hello,</p>
        <p style="font-size: 15px;">Your ${purpose.toLowerCase()} code is:</p>
        <div style="font-size: 28px; font-weight: bold; letter-spacing: 6px; text-align: center; margin: 20px 0; color: #991b1b; background: #fafaf9; padding: 12px; border-radius: 4px;">
          ${code}
        </div>
        <p style="font-size: 13px; color: #78716c;">This code will expire in 10 minutes. Please do not share this code with anyone.</p>
      </div>
    `;

    return this.sendEmail({ to: email, subject, text, html });
  }

  static async sendPasswordReset(email: string, resetUrlOrCode: string) {
    const subject = 'Password Reset Request - Woven Banaras';
    const text = `Your password reset code/token is: ${resetUrlOrCode}. If you did not request this, please ignore this email.`;
    const html = `
      <div style="font-family: serif; padding: 20px; color: #1c1917; max-width: 500px; margin: 0 auto; border: 1px solid #e7e5e4;">
        <h2 style="color: #991b1b; text-align: center;">Woven Banaras</h2>
        <p style="font-size: 16px;">Hello,</p>
        <p style="font-size: 15px;">We received a request to reset your password. Use the verification code below:</p>
        <div style="font-size: 28px; font-weight: bold; letter-spacing: 6px; text-align: center; margin: 20px 0; color: #991b1b; background: #fafaf9; padding: 12px; border-radius: 4px;">
          ${resetUrlOrCode}
        </div>
        <p style="font-size: 13px; color: #78716c;">If you did not request a password reset, please ignore this email.</p>
      </div>
    `;

    return this.sendEmail({ to: email, subject, text, html });
  }
}
