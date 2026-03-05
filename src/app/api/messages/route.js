import { getDb } from '@/lib/db';
import { getAuthUser } from '@/lib/auth';
import { NextResponse } from 'next/server';
import { writeFileSync, mkdirSync, existsSync } from 'fs';
import { join } from 'path';

export const dynamic = 'force-dynamic';

// GET /api/messages?user_id=X - get conversations or messages with a user
export async function GET(req) {
  try {
    const user = getAuthUser(req);
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { searchParams } = new URL(req.url);
    const userId = searchParams.get('user_id');

    const db = getDb();

    if (userId) {
      // Get messages with a specific user
      const messages = db.prepare(`
        SELECT m.*, u.name as sender_name, u.avatar as sender_avatar,
          p.content as ref_post_content, p.image_url as ref_post_image, pu.name as ref_post_author
        FROM messages m
        JOIN users u ON m.sender_id = u.id
        LEFT JOIN posts p ON m.reference_post_id = p.id
        LEFT JOIN users pu ON p.user_id = pu.id
        WHERE (m.sender_id = ? AND m.receiver_id = ?)
           OR (m.sender_id = ? AND m.receiver_id = ?)
        ORDER BY m.created_at ASC
      `).all(user.id, userId, userId, user.id);

      // Mark as read
      db.prepare('UPDATE messages SET is_read = 1 WHERE sender_id = ? AND receiver_id = ? AND is_read = 0')
        .run(userId, user.id);

      return NextResponse.json(messages);
    } else {
      // Get conversation list
      const conversations = db.prepare(`
        SELECT u.id, u.name, u.avatar, u.role,
          m.content as last_message, m.media_type as last_media_type,
          m.created_at as last_message_time,
          (SELECT COUNT(*) FROM messages WHERE sender_id = u.id AND receiver_id = ? AND is_read = 0) as unread_count
        FROM users u
        JOIN messages m ON m.id = (
          SELECT id FROM messages
          WHERE (sender_id = u.id AND receiver_id = ?) OR (sender_id = ? AND receiver_id = u.id)
          ORDER BY created_at DESC LIMIT 1
        )
        WHERE u.id != ?
        ORDER BY m.created_at DESC
      `).all(user.id, user.id, user.id, user.id);

      return NextResponse.json(conversations);
    }
  } catch (e) {
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
}

// POST /api/messages - send message
export async function POST(req) {
  try {
    const user = getAuthUser(req);
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const contentType = req.headers.get('content-type') || '';
    let receiverId, content, mediaUrl = null, mediaType = null, referencePostId = null;

    if (contentType.includes('multipart/form-data')) {
      const formData = await req.formData();
      receiverId = formData.get('receiver_id');
      content = formData.get('content') || '';
      referencePostId = formData.get('reference_post_id') || null;
      const file = formData.get('media');

      if (file && file.size > 0) {
        const dir = join(process.cwd(), 'data', 'uploads', 'messages');
        if (!existsSync(dir)) mkdirSync(dir, { recursive: true });
        const ext = file.name.split('.').pop().toLowerCase();
        const filename = `${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;
        const bytes = await file.arrayBuffer();
        writeFileSync(join(dir, filename), Buffer.from(bytes));
        mediaUrl = `messages/${filename}`;

        if (['jpg','jpeg','png','gif','webp'].includes(ext)) mediaType = 'image';
        else if (['mp4','webm','mov'].includes(ext)) mediaType = 'video';
        else mediaType = 'document';
      }
    } else {
      const body = await req.json();
      receiverId = body.receiver_id;
      content = body.content || '';
      referencePostId = body.reference_post_id || null;
    }

    if (!receiverId) return NextResponse.json({ error: 'Receiver required' }, { status: 400 });
    if (!content && !mediaUrl && !referencePostId) {
      return NextResponse.json({ error: 'Message content required' }, { status: 400 });
    }

    const db = getDb();
    const result = db.prepare(
      'INSERT INTO messages (sender_id, receiver_id, content, media_url, media_type, reference_post_id) VALUES (?, ?, ?, ?, ?, ?)'
    ).run(user.id, receiverId, content || null, mediaUrl, mediaType, referencePostId);

    const message = db.prepare(`
      SELECT m.*, u.name as sender_name, u.avatar as sender_avatar
      FROM messages m JOIN users u ON m.sender_id = u.id WHERE m.id = ?
    `).get(result.lastInsertRowid);

    // Emit via Socket.IO
    const io = globalThis.__socketIO;
    if (io) {
      io.to(`user_${receiverId}`).emit('new_message', message);
    }

    // NOTE: do NOT create a separate `message` notification row —
    // chat deliveries are handled by `new_message` and the Messages UI only.
    // This prevents the Notifications feed from being flooded by chat messages.

    return NextResponse.json(message, { status: 201 });
  } catch (e) {
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
}
