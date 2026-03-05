import { NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import { verifyPassword, generateOTP } from '@/lib/auth';
import { sendOTPEmail } from '@/lib/mailer';

export async function POST(request) {
  try {
    const { email, password } = await request.json();

    if (!email || !password) {
      return NextResponse.json({ error: 'Email and password are required.' }, { status: 400 });
    }

    const db = getDb();
    const user = db.prepare('SELECT * FROM users WHERE email = ?').get(email);
    if (!user) {
      return NextResponse.json({ error: 'Invalid email or password.' }, { status: 401 });
    }

    if (!verifyPassword(password, user.password)) {
      return NextResponse.json({ error: 'Invalid email or password.' }, { status: 401 });
    }

    // Send OTP for 2FA verification
    const otp = generateOTP();
    const otpExpires = new Date(Date.now() + 10 * 60 * 1000).toISOString();
    db.prepare('UPDATE users SET otp_code = ?, otp_expires_at = ? WHERE id = ?').run(otp, otpExpires, user.id);

    await sendOTPEmail(email, otp, user.name);

    const response = {
      message: 'OTP sent to your email. Please verify to complete login.',
      userId: user.id,
      email,
      requiresVerification: true,
    };
    // In development, include OTP in response so user can test
    if (process.env.NODE_ENV !== 'production') response.devOtp = otp;

    return NextResponse.json(response);
  } catch (err) {
    console.error('Login error:', err);
    return NextResponse.json({ error: 'Server error during login.' }, { status: 500 });
  }
}
