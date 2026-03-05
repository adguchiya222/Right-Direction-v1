import { getDb } from '@/lib/db';
import { getAuthUser } from '@/lib/auth';
import { NextResponse } from 'next/server';

// GET /api/qa-rooms/:id/messages
export async function GET(req, { params }) {
  try {
    const user = getAuthUser(req);
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { id } = await params;
    const db = getDb();
    const messages = db.prepare(`
      SELECT qm.*, u.name as sender_name, u.avatar as sender_avatar, u.role as sender_role
      FROM qa_messages qm JOIN users u ON qm.user_id = u.id
      WHERE qm.room_id = ?
      ORDER BY qm.created_at ASC
    `).all(id);

    return NextResponse.json(messages);
  } catch {
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
}

// POST /api/qa-rooms/:id/messages
export async function POST(req, { params }) {
  try {
    const user = getAuthUser(req);
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { id } = await params;
    const { content } = await req.json();
    if (!content?.trim()) return NextResponse.json({ error: 'Content required' }, { status: 400 });

    const db = getDb();
    const result = db.prepare(
      'INSERT INTO qa_messages (room_id, user_id, content) VALUES (?, ?, ?)'
    ).run(id, user.id, content.trim());

    const msg = db.prepare(`
      SELECT qm.*, u.name as sender_name, u.avatar as sender_avatar, u.role as sender_role
      FROM qa_messages qm JOIN users u ON qm.user_id = u.id WHERE qm.id = ?
    `).get(result.lastInsertRowid);

    // Broadcast via Socket.IO
    const io = globalThis.__socketIO;
    if (io) io.to(`qa_${id}`).emit('qa_message', msg);

    return NextResponse.json(msg, { status: 201 });
  } catch {
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
}
