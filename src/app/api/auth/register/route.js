import { NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import { hashPassword, generateOTP } from '@/lib/auth';
import { sendOTPEmail } from '@/lib/mailer';

export async function POST(request) {
  try {
    const body = await request.json();
    const { name, email, password, role, qualification, expertise_field, description, city, state, country, language } = body;

    if (!name || !email || !password || !role) {
      return NextResponse.json({ error: 'Name, email, password and role are required.' }, { status: 400 });
    }
    if (!['learner', 'scholar'].includes(role)) {
      return NextResponse.json({ error: 'Role must be learner or scholar.' }, { status: 400 });
    }
    if (password.length < 6) {
      return NextResponse.json({ error: 'Password must be at least 6 characters.' }, { status: 400 });
    }

    const db = getDb();
    const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
    if (existing) {
      return NextResponse.json({ error: 'Email already exists.' }, { status: 409 });
    }

    const hashedPw = hashPassword(password);
    const otp = generateOTP();
    const otpExpires = new Date(Date.now() + 10 * 60 * 1000).toISOString();

    const result = db.prepare(`
      INSERT INTO users (name, email, password, role, qualification, expertise_field, description, city, state, country, language, otp_code, otp_expires_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(name, email, hashedPw, role, qualification || '', expertise_field || '', description || '', city || '', state || '', country || '', language || 'en', otp, otpExpires);

    await sendOTPEmail(email, otp, name);

    const response = {
      message: 'Registration successful. Please verify your email with the OTP sent.',
      userId: result.lastInsertRowid,
      email,
    };
    // In development, include OTP in response so user can test
    if (process.env.NODE_ENV !== 'production') response.devOtp = otp;

    return NextResponse.json(response, { status: 201 });
  } catch (err) {
    console.error('Register error:', err);
    return NextResponse.json({ error: 'Server error during registration.' }, { status: 500 });
  }
}
