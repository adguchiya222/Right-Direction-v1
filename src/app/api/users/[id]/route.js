import { getDb } from '@/lib/db';
import { getAuthUser } from '@/lib/auth';
import { NextResponse } from 'next/server';

// GET /api/users/:id - get user profile
export async function GET(req, { params }) {
  try {
    const authUser = getAuthUser(req);
    if (!authUser) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { id } = await params;
    const db = getDb();
    const user = db.prepare(`
      SELECT id, name, email, role, avatar, cover_photo, bio, qualification,
        expertise_field, description, city, state, country, language,
        is_profile_locked, created_at
      FROM users WHERE id = ?
    `).get(id);

    if (!user) return NextResponse.json({ error: 'User not found' }, { status: 404 });

    // Check if profile is locked and not connected
    if (user.is_profile_locked && user.id !== authUser.id) {
      const connection = db.prepare(
        'SELECT id FROM connections WHERE status = ? AND ((requester_id = ? AND receiver_id = ?) OR (requester_id = ? AND receiver_id = ?))'
      ).get('accepted', authUser.id, user.id, user.id, authUser.id);

      if (!connection) {
        // Return limited info for locked profiles
        return NextResponse.json({
          id: user.id, name: user.name, avatar: user.avatar, role: user.role,
          is_profile_locked: true, locked: true,
          city: user.city, country: user.country,
        });
      }
    }

    // Stats
    const postCount = db.prepare('SELECT COUNT(*) as c FROM posts WHERE user_id = ?').get(id).c;
    const connectionCount = db.prepare(
      'SELECT COUNT(*) as c FROM connections WHERE status = ? AND (requester_id = ? OR receiver_id = ?)'
    ).get('accepted', id, id).c;

    // Connection status with auth user
    let connectionStatus = null;
    if (authUser.id !== parseInt(id)) {
      const conn = db.prepare(
        'SELECT * FROM connections WHERE (requester_id = ? AND receiver_id = ?) OR (requester_id = ? AND receiver_id = ?)'
      ).get(authUser.id, id, id, authUser.id);
      if (conn) {
        connectionStatus = { status: conn.status, isRequester: conn.requester_id === authUser.id };
      }
    }

    return NextResponse.json({ ...user, post_count: postCount, connection_count: connectionCount, connection_status: connectionStatus });
  } catch {
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
}
