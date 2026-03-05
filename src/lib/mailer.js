const nodemailer = require('nodemailer');

let transporter = null;

function getTransporter() {
  if (transporter) return transporter;

  const host = process.env.SMTP_HOST;
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;

  if (!host || !user || !pass || user === 'your-email@gmail.com') {
    console.warn('[Mailer] SMTP not configured - OTPs will be logged to console');
    return null;
  }

  transporter = nodemailer.createTransport({
    host,
    port: parseInt(process.env.SMTP_PORT || '587'),
    secure: false,
    auth: { user, pass },
  });

  return transporter;
}

async function sendOTPEmail(toEmail, otp, userName) {
  const t = getTransporter();

  const html = `
    <div style="font-family: 'Segoe UI', sans-serif; max-width: 480px; margin: 0 auto; padding: 32px; background: linear-gradient(135deg, #064e3b 0%, #059669 100%); border-radius: 16px;">
      <div style="text-align: center; margin-bottom: 24px;">
        <h1 style="color: #fcd34d; font-size: 28px; margin: 0;">☪ Right Direction</h1>
        <p style="color: #d1fae5; margin-top: 8px;">Your Islamic Learning Community</p>
      </div>
      <div style="background: white; border-radius: 12px; padding: 32px; text-align: center;">
        <p style="color: #374151; font-size: 16px; margin-bottom: 8px;">Assalamu Alaikum ${userName || ''},</p>
        <p style="color: #6b7280; font-size: 14px; margin-bottom: 24px;">Your verification code is:</p>
        <div style="background: #f0fdf4; border: 2px dashed #059669; border-radius: 12px; padding: 20px; margin-bottom: 24px;">
          <span style="font-size: 36px; font-weight: bold; letter-spacing: 8px; color: #064e3b;">${otp}</span>
        </div>
        <p style="color: #9ca3af; font-size: 12px;">This code expires in 10 minutes. Do not share it with anyone.</p>
      </div>
    </div>
  `;

  if (!t) {
    console.log(`\n🔑 [OTP for ${toEmail}]: ${otp}\n`);
    return true;
  }

  try {
    await t.sendMail({
      from: `"Right Direction" <${process.env.SMTP_USER}>`,
      to: toEmail,
      subject: `${otp} - Your Right Direction Verification Code`,
      html,
    });
    return true;
  } catch (err) {
    console.error('[Mailer] Send failed:', err.message);
    console.log(`\n🔑 [OTP for ${toEmail}]: ${otp}\n`);
    return true;
  }
}

module.exports = { sendOTPEmail };
