import { getDb } from '@/lib/db';
import { getAuthUser } from '@/lib/auth';
import { NextResponse } from 'next/server';

// POST /api/posts/:id/like - toggle like
export async function POST(req, { params }) {
  try {
    const user = getAuthUser(req);
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { id } = await params;
    const db = getDb();
    const existing = db.prepare('SELECT id FROM likes WHERE post_id = ? AND user_id = ?').get(id, user.id);

    if (existing) {
      db.prepare('DELETE FROM likes WHERE id = ?').run(existing.id);
      return NextResponse.json({ liked: false });
    } else {
      db.prepare('INSERT INTO likes (post_id, user_id) VALUES (?, ?)').run(id, user.id);
      // Notify post owner
      const post = db.prepare('SELECT user_id FROM posts WHERE id = ?').get(id);
      if (post && post.user_id !== user.id) {
        const notifResult = db.prepare('INSERT INTO notifications (user_id, from_user_id, type, reference_id) VALUES (?, ?, ?, ?)')
          .run(post.user_id, user.id, 'like', id);
        
        // Emit real-time notification
        const io = globalThis.__socketIO;
        if (io) {
          const notif = db.prepare(`
            SELECT n.*, u.name as from_name, u.avatar as from_avatar
            FROM notifications n JOIN users u ON n.from_user_id = u.id WHERE n.id = ?
          `).get(notifResult.lastInsertRowid);
          if (notif) io.to(`user_${post.user_id}`).emit('notification', notif);
        }
      }
      return NextResponse.json({ liked: true });
    }
  } catch {
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
}
