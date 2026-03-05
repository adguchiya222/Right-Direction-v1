import { NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import { getAuthUser, verifyPassword, hashPassword } from '@/lib/auth';

export async function PUT(request) {
  try {
    const authUser = getAuthUser(request);
    if (!authUser) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { currentPassword, newPassword } = await request.json();
    if (!currentPassword || !newPassword) {
      return NextResponse.json({ error: 'Current and new password are required.' }, { status: 400 });
    }
    if (newPassword.length < 6) {
      return NextResponse.json({ error: 'New password must be at least 6 characters.' }, { status: 400 });
    }

    const db = getDb();
    const user = db.prepare('SELECT * FROM users WHERE id = ?').get(authUser.id);
    if (!user) return NextResponse.json({ error: 'User not found.' }, { status: 404 });

    if (!verifyPassword(currentPassword, user.password)) {
      return NextResponse.json({ error: 'Current password is incorrect.' }, { status: 400 });
    }

    const hashed = hashPassword(newPassword);
    db.prepare('UPDATE users SET password = ? WHERE id = ?').run(hashed, authUser.id);

    return NextResponse.json({ message: 'Password changed successfully.' });
  } catch (err) {
    console.error('Change password error:', err);
    return NextResponse.json({ error: 'Server error.' }, { status: 500 });
  }
}
