import { getDb } from '@/lib/db';
import { getAuthUser } from '@/lib/auth';
import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

// GET /api/qa-rooms
export async function GET(req) {
  try {
    const user = getAuthUser(req);
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { searchParams } = new URL(req.url);
    const myRooms = searchParams.get('my') === 'true';

    const db = getDb();
    let rooms;

    if (myRooms) {
      rooms = db.prepare(`
        SELECT qr.*, u.name as host_name, u.avatar as host_avatar,
          (SELECT COUNT(*) FROM qa_requests WHERE room_id = qr.id AND status = 'accepted') as member_count,
          (SELECT COUNT(*) FROM qa_requests WHERE room_id = qr.id AND status = 'pending') as pending_count
        FROM qa_rooms qr JOIN users u ON qr.host_id = u.id
        WHERE qr.host_id = ? OR qr.id IN (SELECT room_id FROM qa_requests WHERE user_id = ? AND status = 'accepted')
        ORDER BY qr.created_at DESC
      `).all(user.id, user.id);
    } else {
      rooms = db.prepare(`
        SELECT qr.*, u.name as host_name, u.avatar as host_avatar,
          (SELECT COUNT(*) FROM qa_requests WHERE room_id = qr.id AND status = 'accepted') as member_count
        FROM qa_rooms qr JOIN users u ON qr.host_id = u.id
        WHERE qr.is_active = 1
        ORDER BY qr.created_at DESC
      `).all();
    }

    // Add user's status in each room
    rooms = rooms.map(room => {
      const req = db.prepare('SELECT status FROM qa_requests WHERE room_id = ? AND user_id = ?').get(room.id, user.id);
      return { ...room, user_status: req?.status || null, is_host: room.host_id === user.id };
    });

    return NextResponse.json(rooms);
  } catch {
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
}

// POST /api/qa-rooms - create room
export async function POST(req) {
  try {
    const user = getAuthUser(req);
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { title, topic, description, capacity, join_mode } = await req.json();
    if (!title?.trim() || !topic?.trim()) {
      return NextResponse.json({ error: 'Title and topic required' }, { status: 400 });
    }

    const db = getDb();
    const result = db.prepare(
      'INSERT INTO qa_rooms (host_id, title, topic, description, capacity, join_mode) VALUES (?, ?, ?, ?, ?, ?)'
    ).run(user.id, title.trim(), topic.trim(), description || null, capacity || 50, join_mode || 'open');

    const room = db.prepare(`
      SELECT qr.*, u.name as host_name, u.avatar as host_avatar, 0 as member_count
      FROM qa_rooms qr JOIN users u ON qr.host_id = u.id WHERE qr.id = ?
    `).get(result.lastInsertRowid);

    return NextResponse.json({ ...room, is_host: true, user_status: null }, { status: 201 });
  } catch {
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
}
