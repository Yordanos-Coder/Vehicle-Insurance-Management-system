import nodemailer from 'nodemailer';
let transporter = null;
const emailUser = process.env.EMAIL_USER || process.env.EMAIL_FROM || null;
const emailPass = process.env.EMAIL_PASS || process.env.EMAIL_PASSWORD || null;
const emailHost = process.env.EMAIL_HOST || null;
const emailPort = process.env.EMAIL_PORT ? parseInt(process.env.EMAIL_PORT, 10) : null;

if (emailUser && emailPass && (emailHost || process.env.EMAIL_SERVICE)) {
  try {
    if (emailHost) {
      transporter = nodemailer.createTransport({
        host: emailHost,
        port: emailPort || 587,
        secure: false,
        auth: { user: emailUser, pass: emailPass }
      });
    } else {

      transporter = nodemailer.createTransport({
        service: process.env.EMAIL_SERVICE || 'gmail',
        auth: { user: emailUser, pass: emailPass }
      });
    }
    transporter.verify().then(() => {
      console.log('✅ Email server connection verified successfully');
    }).catch(err => {
      console.warn('❌ Email server verification failed:', err && err.message ? err.message : err);
      transporter = null;
    });
  } catch (err) {
    console.warn('❌ Failed to create email transporter:', err && err.message ? err.message : err);
    transporter = null;
  }
} else {
  console.log('ℹ️ Email transporter not configured — emails will be logged to console (development fallback)');
}

export const sendVerificationEmail = async (userEmail, verificationToken, fromAddress) => {
  const frontendLink = `${process.env.FRONTEND_URL || 'http://localhost:3000'}/verify-email?token=${verificationToken}`;
  const backendLink = `${process.env.BACKEND_URL || `http://localhost:${process.env.PORT || 5000}`}/api/auth/verify-email?token=${verificationToken}`;

  const html = `
    <h2>Verify Your Email</h2>
    <p>Please click the link below to verify your email address:</p>
    <p><a href="${frontendLink}" target="_blank">Verify Email (frontend)</a></p>
    <p>If that doesn't work, use this backend link:</p>
    <p><a href="${backendLink}" target="_blank">Verify Email (backend)</a></p>
    <br/><br/>
    <p>This link will expire in 24 hours.</p>
  `;

  const fromAddr = fromAddress || process.env.EMAIL_FROM || emailUser || 'noreply@abayvims.com';
  if (!transporter) {
    console.log('📧 [EMAIL LOG] Verification Email:');
    console.log('To:', userEmail);
    console.log('From:', fromAddr);
    console.log('Frontend Verification Link:', frontendLink);
    console.log('Backend Verification Link:', backendLink);
    return { message: 'logged', verificationLink: frontendLink, backendLink };
  }

  try {
    const info = await transporter.sendMail({
      from: fromAddr,
      to: userEmail,
      subject: 'Verify your email - ABAY VIMS',
      html
    });

    console.log(`✅ Verification email sent to: ${userEmail}`);
    return { message: 'sent', verificationLink: frontendLink, backendLink, info };
  } catch (err) {
    console.error('❌ Failed to send verification email:', err && err.message ? err.message : err);

    return { message: 'error', error: err && err.message ? err.message : String(err), verificationLink: frontendLink, backendLink };
  }
};

export const sendPasswordResetEmail = async (user, resetToken, fromAddress) => {
  const frontendLink = `${process.env.FRONTEND_URL || 'http://localhost:3000'}/reset-password/${resetToken}?email=${encodeURIComponent(user.email)}`;
  const backendLink = `${process.env.BACKEND_URL || `http://localhost:${process.env.PORT || 5000}`}/api/auth/reset-password?token=${resetToken}`;
  const html = `
    <div style="font-family: Arial, sans-serif; background:#f6f6f6; padding:20px;">
      <div style="max-width:700px;margin:0 auto;background:#ffffff;border-radius:6px;overflow:hidden;box-shadow:0 2px 8px rgba(0,0,0,0.05);">
        <div style="background:#d94343;color:#fff;padding:28px 24px;text-align:center;font-size:24px;font-weight:700;">Password Reset Request</div>
        <div style="padding:28px 24px;color:#333;line-height:1.6;font-size:16px;">
          <p style="margin:0 0 12px">Hello ${user.fullName ? user.fullName.split(' ')[0] : ''},</p>
          <p style="margin:0 0 16px">We received a request to reset your password for your ABAY VIMS account. Click the button below to reset your password. This link will expire in 1 hour.</p>
          <p style="text-align:center;margin:22px 0;">
            <a href="${frontendLink}" target="_blank" style="display:inline-block;padding:12px 24px;background:#d94343;color:#fff;border-radius:6px;text-decoration:none;font-weight:600;">Reset Password</a>
          </p>
          <p style="color:#666;font-size:13px;margin:0 0 8px;">If the button does not work, copy and paste the URL below into your browser:</p>
          <p style="word-break:break-all;color:#0066cc;font-size:13px;margin:0 0 8px;"><a href="${frontendLink}" target="_blank">${frontendLink}</a></p>
          <hr style="border:none;border-top:1px solid #eee;margin:18px 0;" />
          <p style="color:#888;font-size:12px;margin:0;">If you did not request a password reset, please ignore this email or contact support.</p>
        </div>
      </div>
    </div>
  `;

  const fromAddr = fromAddress || process.env.EMAIL_FROM || emailUser || 'noreply@abayvims.com';

  if (!transporter) {
    console.log('📧 [EMAIL LOG] Password Reset Email:');
    console.log('To:', user.email);
    console.log('From:', fromAddr);
    console.log('Frontend Reset Link:', frontendLink);
    console.log('Backend Reset Link:', backendLink);
    return { message: 'logged', frontendLink, backendLink };
  }

  try {
    const info = await transporter.sendMail({
      from: fromAddr,
      to: user.email,
      subject: 'Password reset instructions - ABAY VIMS',
      html
    });
    console.log(`✅ Password reset email sent to: ${user.email}`);
    return { message: 'sent', frontendLink, backendLink, info };
  } catch (err) {
    console.error('❌ Failed to send password reset email:', err && err.message ? err.message : err);
    return { message: 'error', error: err && err.message ? err.message : String(err), frontendLink, backendLink };
  }
};

export const isTransporterReady = () => {
  return {
    ready: !!transporter,
    usingService: !!process.env.EMAIL_SERVICE,
    host: process.env.EMAIL_HOST || null,
    port: process.env.EMAIL_PORT ? parseInt(process.env.EMAIL_PORT, 10) : null,
    user: process.env.EMAIL_USER || process.env.EMAIL_FROM || null,
  };
};

export default { sendVerificationEmail, sendPasswordResetEmail, isTransporterReady };