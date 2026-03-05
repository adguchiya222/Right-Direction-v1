import { getDb } from '@/lib/db';
import { getAuthUser } from '@/lib/auth';
import { NextResponse } from 'next/server';

// GET /api/posts/:id/comments
export async function GET(req, { params }) {
  try {
    const user = getAuthUser(req);
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { id } = await params;
    const { searchParams } = new URL(req.url);
    const parentId = searchParams.get('parent_id');

    const db = getDb();
    let comments;

    if (parentId) {
      comments = db.prepare(`
        SELECT c.*, u.name as commenter_name, u.avatar,
          (SELECT COUNT(*) FROM comment_likes WHERE comment_id = c.id) as like_count,
          (SELECT COUNT(*) FROM comment_likes WHERE comment_id = c.id AND user_id = ?) as user_liked
        FROM comments c JOIN users u ON c.user_id = u.id
        WHERE c.post_id = ? AND c.parent_id = ?
        ORDER BY c.created_at ASC
      `).all(user.id, id, parentId);
    } else {
      comments = db.prepare(`
        SELECT c.*, u.name as commenter_name, u.avatar,
          (SELECT COUNT(*) FROM comment_likes WHERE comment_id = c.id) as like_count,
          (SELECT COUNT(*) FROM comment_likes WHERE comment_id = c.id AND user_id = ?) as user_liked,
          (SELECT COUNT(*) FROM comments WHERE parent_id = c.id) as reply_count
        FROM comments c JOIN users u ON c.user_id = u.id
        WHERE c.post_id = ? AND c.parent_id IS NULL
        ORDER BY c.created_at DESC
      `).all(user.id, id);
    }

    return NextResponse.json(comments);
  } catch {
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
}

// POST /api/posts/:id/comments
export async function POST(req, { params }) {
  try {
    const user = getAuthUser(req);
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { id } = await params;
    const { content, parent_id } = await req.json();
    if (!content?.trim()) return NextResponse.json({ error: 'Content required' }, { status: 400 });

    const db = getDb();
    const result = db.prepare(
      'INSERT INTO comments (post_id, user_id, content, parent_id) VALUES (?, ?, ?, ?)'
    ).run(id, user.id, content.trim(), parent_id || null);

    // Notify post owner
    const post = db.prepare('SELECT user_id FROM posts WHERE id = ?').get(id);
    if (post && post.user_id !== user.id) {
      const notifResult = db.prepare('INSERT INTO notifications (user_id, from_user_id, type, reference_id) VALUES (?, ?, ?, ?)')
        .run(post.user_id, user.id, 'comment', id);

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

    const comment = db.prepare(`
      SELECT c.*, u.name as commenter_name, u.avatar, 0 as like_count, 0 as user_liked, 0 as reply_count
      FROM comments c JOIN users u ON c.user_id = u.id WHERE c.id = ?
    `).get(result.lastInsertRowid);

    return NextResponse.json(comment, { status: 201 });
  } catch {
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
}
