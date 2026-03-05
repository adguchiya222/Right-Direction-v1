import { getDb } from '@/lib/db';
import { getAuthUser } from '@/lib/auth';
import { NextResponse } from 'next/server';
import { writeFileSync, mkdirSync, existsSync } from 'fs';
import { join } from 'path';

export const dynamic = 'force-dynamic';

// GET /api/posts - list posts (feed or user's posts)
export async function GET(req) {
  try {
    const user = getAuthUser(req);
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { searchParams } = new URL(req.url);
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '10');
    const userId = searchParams.get('user_id');
    const offset = (page - 1) * limit;

    const db = getDb();
    let query, params;

    if (userId) {
      query = `
        SELECT p.*, u.name as author_name, u.avatar, u.role,
          (SELECT COUNT(*) FROM likes WHERE post_id = p.id) as like_count,
          (SELECT COUNT(*) FROM comments WHERE post_id = p.id) as comment_count,
          (SELECT COUNT(*) FROM likes WHERE post_id = p.id AND user_id = ?) as user_liked
        FROM posts p JOIN users u ON p.user_id = u.id
        WHERE p.user_id = ?
        ORDER BY p.created_at DESC LIMIT ? OFFSET ?
      `;
      params = [user.id, userId, limit, offset];
    } else {
      query = `
        SELECT p.*, u.name as author_name, u.avatar, u.role,
          (SELECT COUNT(*) FROM likes WHERE post_id = p.id) as like_count,
          (SELECT COUNT(*) FROM comments WHERE post_id = p.id) as comment_count,
          (SELECT COUNT(*) FROM likes WHERE post_id = p.id AND user_id = ?) as user_liked
        FROM posts p JOIN users u ON p.user_id = u.id
        ORDER BY p.created_at DESC LIMIT ? OFFSET ?
      `;
      params = [user.id, limit, offset];
    }

    const posts = db.prepare(query).all(...params);
    return NextResponse.json(posts);
  } catch (e) {
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
}

// POST /api/posts - create post
export async function POST(req) {
  try {
    const user = getAuthUser(req);
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const formData = await req.formData();
    const content = formData.get('content') || '';
    const image = formData.get('image');

    if (!content && !image) {
      return NextResponse.json({ error: 'Post must have content or image' }, { status: 400 });
    }

    let imagePath = null;
    if (image && image.size > 0) {
      const dir = join(process.cwd(), 'data', 'uploads', 'posts');
      if (!existsSync(dir)) mkdirSync(dir, { recursive: true });
      const ext = image.name.split('.').pop();
      const filename = `${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;
      const bytes = await image.arrayBuffer();
      writeFileSync(join(dir, filename), Buffer.from(bytes));
      imagePath = `posts/${filename}`;
    }

    const db = getDb();
    const result = db.prepare(
      'INSERT INTO posts (user_id, content, image_url) VALUES (?, ?, ?)'
    ).run(user.id, content || null, imagePath);

    const post = db.prepare(`
      SELECT p.*, u.name as author_name, u.avatar, u.role, 0 as like_count, 0 as comment_count, 0 as user_liked
      FROM posts p JOIN users u ON p.user_id = u.id WHERE p.id = ?
    `).get(result.lastInsertRowid);

    return NextResponse.json(post, { status: 201 });
  } catch (e) {
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
}
