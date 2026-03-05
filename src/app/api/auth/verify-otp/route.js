import { NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import { generateToken, generateOTP } from '@/lib/auth';
import { sendOTPEmail } from '@/lib/mailer';

export async function POST(request) {
  try {
    const { email, otp, action } = await request.json();

    if (!email) {
      return NextResponse.json({ error: 'Email is required.' }, { status: 400 });
    }

    const db = getDb();

    // Resend OTP
    if (action === 'resend') {
      const user = db.prepare('SELECT * FROM users WHERE email = ?').get(email);
      if (!user) return NextResponse.json({ error: 'User not found.' }, { status: 404 });

      const newOtp = generateOTP();
      const otpExpires = new Date(Date.now() + 10 * 60 * 1000).toISOString();
      db.prepare('UPDATE users SET otp_code = ?, otp_expires_at = ? WHERE id = ?').run(newOtp, otpExpires, user.id);
      await sendOTPEmail(email, newOtp, user.name);

      const resendResponse = { message: 'New OTP sent.' };
      if (process.env.NODE_ENV !== 'production') resendResponse.devOtp = newOtp;
      return NextResponse.json(resendResponse);
    }

    // Verify OTP
    if (!otp) {
      return NextResponse.json({ error: 'OTP is required.' }, { status: 400 });
    }

    const user = db.prepare('SELECT * FROM users WHERE email = ?').get(email);
    if (!user) {
      return NextResponse.json({ error: 'User not found.' }, { status: 404 });
    }

    if (!user.otp_code || user.otp_code !== otp) {
      return NextResponse.json({ error: 'Invalid OTP.' }, { status: 400 });
    }

    if (new Date(user.otp_expires_at) < new Date()) {
      return NextResponse.json({ error: 'OTP has expired. Please request a new one.' }, { status: 400 });
    }

    // Clear OTP and mark as verified
    db.prepare('UPDATE users SET otp_code = NULL, otp_expires_at = NULL, is_verified = 1 WHERE id = ?').run(user.id);

    const token = generateToken(user);
    const { password: _, otp_code: __, otp_expires_at: ___, ...safeUser } = user;

    const response = NextResponse.json({ token, user: safeUser });
    response.cookies.set('rd_token', token, {
      httpOnly: false,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 30 * 24 * 60 * 60,
      path: '/',
    });

    return response;
  } catch (err) {
    console.error('Verify OTP error:', err);
    return NextResponse.json({ error: 'Server error.' }, { status: 500 });
  }
}
