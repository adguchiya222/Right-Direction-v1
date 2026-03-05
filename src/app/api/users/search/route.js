import { getDb } from '@/lib/db';
import { getAuthUser } from '@/lib/auth';
import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

// GET /api/users/search?q=... - search users
export async function GET(req) {
  try {
    const user = getAuthUser(req);
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { searchParams } = new URL(req.url);
    const q = searchParams.get('q') || '';
    const role = searchParams.get('role');

    const db = getDb();
    let query = `SELECT id, name, avatar, role, bio, qualification, expertise_field, city, state, country FROM users WHERE id != ?`;
    const params = [user.id];

    if (q) {
      query += ` AND (LOWER(name) LIKE ? OR LOWER(bio) LIKE ? OR LOWER(qualification) LIKE ? OR LOWER(expertise_field) LIKE ?)`;
      const s = `%${q.toLowerCase()}%`;
      params.push(s, s, s, s);
    }

    if (role && role !== 'all') {
      query += ` AND role = ?`;
      params.push(role);
    }

    query += ` ORDER BY role = 'scholar' DESC, name ASC LIMIT 50`;

    const users = db.prepare(query).all(...params);
    return NextResponse.json(users);
  } catch {
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
}
