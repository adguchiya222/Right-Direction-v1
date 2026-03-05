import { NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import { verifyPassword, generateToken, verifyToken, generateOTP } from '@/lib/auth';
import { sendOTPEmail } from '@/lib/mailer';

export async function POST(request) {
  try {
    const { email, otp, resend } = await request.json();
    if (!email) return NextResponse.json({ error: 'Email is required.' }, { status: 400 });

    const db = getDb();
    const user = db.prepare('SELECT * FROM users WHERE email = ?').get(email);
    if (!user) return NextResponse.json({ error: 'User not found.' }, { status: 404 });

    // Resend OTP
    if (resend) {
      const newOtp = generateOTP();
      const otpExpires = new Date(Date.now() + 10 * 60 * 1000).toISOString();
      db.prepare('UPDATE users SET otp_code = ?, otp_expires_at = ? WHERE id = ?').run(newOtp, otpExpires, user.id);
      try { await sendOTPEmail(email, newOtp, user.name); } catch {}
      const response = { message: 'New OTP sent.' };
      if (process.env.NODE_ENV !== 'production') response.devOtp = newOtp;
      return NextResponse.json(response);
    }

    if (!otp) return NextResponse.json({ error: 'OTP is required.' }, { status: 400 });

    // Verify OTP
    if (user.otp_code !== otp) {
      return NextResponse.json({ error: 'Invalid OTP.' }, { status: 400 });
    }

    if (user.otp_expires_at && new Date(user.otp_expires_at) < new Date()) {
      return NextResponse.json({ error: 'OTP has expired. Please request a new one.' }, { status: 400 });
    }

    // Clear OTP and mark verified
    db.prepare('UPDATE users SET otp_code = NULL, otp_expires_at = NULL, is_verified = 1 WHERE id = ?').run(user.id);

    // Generate token
    const token = generateToken(user);
    const { password: _, otp_code, otp_expires_at, ...safeUser } = user;

    return NextResponse.json({ token, user: safeUser });
  } catch (err) {
    console.error('Verify error:', err);
    return NextResponse.json({ error: 'Server error during verification.' }, { status: 500 });
  }
}
