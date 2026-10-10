import nodemailer from 'nodemailer';
import dotenv from 'dotenv';

dotenv.config();

let transporter = null;

if (process.env.SMTP_USER && process.env.SMTP_PASS) {
  transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST || 'smtp.gmail.com',
    port: Number(process.env.SMTP_PORT) || 587,
    secure: false,
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS
    }
  });
}

/**
 * Send Email Verification Link (Valid 24 Hours)
 */
export const sendVerificationEmail = async (email, name, token) => {
  const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:5173';
  const verifyLink = `${frontendUrl}/auth/verify-email?token=${token}`;

  console.log(`\n======================================================`);
  console.log(`📧 [EMAIL SERVICE] Email Verification Link for ${email}:`);
  console.log(`🔗 Link: ${verifyLink}`);
  console.log(`⏰ Valid for: 24 hours`);
  console.log(`======================================================\n`);

  if (!transporter) {
    return { delivered: false, mode: 'console', link: verifyLink };
  }

  try {
    await transporter.sendMail({
      from: process.env.EMAIL_FROM || '"Nearby Platform" <no-reply@nearby.in>',
      to: email,
      subject: 'Verify your email address - Nearby Logistics',
      html: `
        <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; padding: 24px; border: 1px solid #e2e8f0; border-radius: 8px;">
          <h2 style="color: #0f172a;">Welcome to Nearby, ${name || 'Customer'}!</h2>
          <p style="color: #475569; font-size: 16px;">
            Thank you for registering. Please click the button below to verify your email address and activate your account:
          </p>
          <div style="margin: 24px 0;">
            <a href="${verifyLink}" style="background-color: #2563eb; color: #ffffff; padding: 12px 24px; border-radius: 6px; text-decoration: none; font-weight: 600; display: inline-block;">
              Verify Email Address
            </a>
          </div>
          <p style="color: #64748b; font-size: 14px;">This link will expire in 24 hours. If you did not create an account, you can ignore this email.</p>
        </div>
      `
    });
    return { delivered: true, mode: 'smtp' };
  } catch (err) {
    console.warn('SMTP dispatch note:', err.message);
    return { delivered: false, error: err.message, link: verifyLink };
  }
};

/**
 * Send Password Reset Link (Valid 30 Minutes)
 */
export const sendPasswordResetEmail = async (email, name, token) => {
  const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:5173';
  const resetLink = `${frontendUrl}/auth/reset-password?token=${token}`;

  console.log(`\n======================================================`);
  console.log(`🔑 [EMAIL SERVICE] Password Reset Link for ${email}:`);
  console.log(`🔗 Link: ${resetLink}`);
  console.log(`⏰ Valid for: 30 minutes (Single Use)`);
  console.log(`======================================================\n`);

  if (!transporter) {
    return { delivered: false, mode: 'console', link: resetLink };
  }

  try {
    await transporter.sendMail({
      from: process.env.EMAIL_FROM || '"Nearby Platform" <no-reply@nearby.in>',
      to: email,
      subject: 'Reset your password - Nearby Logistics',
      html: `
        <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; padding: 24px; border: 1px solid #e2e8f0; border-radius: 8px;">
          <h2 style="color: #0f172a;">Password Reset Request</h2>
          <p style="color: #475569; font-size: 16px;">
            Hi ${name || 'User'}, we received a request to reset your password. Click the button below to choose a new password:
          </p>
          <div style="margin: 24px 0;">
            <a href="${resetLink}" style="background-color: #2563eb; color: #ffffff; padding: 12px 24px; border-radius: 6px; text-decoration: none; font-weight: 600; display: inline-block;">
              Reset Password
            </a>
          </div>
          <p style="color: #64748b; font-size: 14px;">This single-use link is valid for 30 minutes. If you did not request a password reset, please ignore this email.</p>
        </div>
      `
    });
    return { delivered: true, mode: 'smtp' };
  } catch (err) {
    console.warn('SMTP dispatch note:', err.message);
    return { delivered: false, error: err.message, link: resetLink };
  }
};

/**
 * Send Google Account Notice Email
 */
export const sendGoogleNoticeEmail = async (email, name) => {
  console.log(`\n======================================================`);
  console.log(`ℹ️ [EMAIL SERVICE] Google Account Notice for ${email}:`);
  console.log(`Account was created via Google Sign-In. Use "Sign In with Google".`);
  console.log(`======================================================\n`);

  if (!transporter) return { delivered: false, mode: 'console' };

  try {
    await transporter.sendMail({
      from: process.env.EMAIL_FROM || '"Nearby Platform" <no-reply@nearby.in>',
      to: email,
      subject: 'Your Nearby Account Login Method',
      html: `
        <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; padding: 24px; border: 1px solid #e2e8f0; border-radius: 8px;">
          <h2 style="color: #0f172a;">Google Sign-In Account</h2>
          <p style="color: #475569; font-size: 16px;">
            Hi ${name || 'User'}, you registered using Google Sign-In. Your account does not use a standalone password.
          </p>
          <p style="color: #475569; font-size: 16px;">
            Please log in using the <strong>Sign in with Google</strong> button on the login screen.
          </p>
        </div>
      `
    });
    return { delivered: true, mode: 'smtp' };
  } catch (err) {
    return { delivered: false, error: err.message };
  }
};
