import { getDb } from '@/lib/db';
import { getAuthUser } from '@/lib/auth';
import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

// GET /api/notifications
export async function GET(req) {
  try {
    const user = getAuthUser(req);
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const db = getDb();
    const notifications = db.prepare(`
      SELECT n.*, u.name as from_name, u.avatar as from_avatar
      FROM notifications n
      LEFT JOIN users u ON n.from_user_id = u.id
      WHERE n.user_id = ? AND n.type != 'message'
      ORDER BY n.created_at DESC
      LIMIT 50
    `).all(user.id);

    return NextResponse.json(notifications);
  } catch {
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
}
