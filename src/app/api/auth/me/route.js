import { NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import { getAuthUser } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function GET(request) {
  try {
    const decoded = getAuthUser(request);
    if (!decoded) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const db = getDb();
    const user = db.prepare(
      'SELECT id, name, email, role, avatar, cover_photo, bio, qualification, expertise_field, description, city, state, country, language, is_profile_locked, is_verified, created_at FROM users WHERE id = ?'
    ).get(decoded.id);
    if (!user) return NextResponse.json({ error: 'User not found.' }, { status: 404 });

    return NextResponse.json({ user });
  } catch (err) {
    console.error('Get me error:', err);
    return NextResponse.json({ error: 'Server error.' }, { status: 500 });
  }
}
