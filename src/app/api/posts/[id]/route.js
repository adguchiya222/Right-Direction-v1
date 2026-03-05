import { getDb } from '@/lib/db';
import { getAuthUser } from '@/lib/auth';
import { NextResponse } from 'next/server';

// DELETE /api/posts/:id
export async function DELETE(req, { params }) {
  try {
    const user = getAuthUser(req);
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { id } = await params;
    const db = getDb();
    const post = db.prepare('SELECT * FROM posts WHERE id = ?').get(id);
    if (!post) return NextResponse.json({ error: 'Not found' }, { status: 404 });
    if (post.user_id !== user.id) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });

    db.prepare('DELETE FROM likes WHERE post_id = ?').run(id);
    db.prepare('DELETE FROM comment_likes WHERE comment_id IN (SELECT id FROM comments WHERE post_id = ?)').run(id);
    db.prepare('DELETE FROM comments WHERE post_id = ?').run(id);
    db.prepare('DELETE FROM posts WHERE id = ?').run(id);

    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
}
